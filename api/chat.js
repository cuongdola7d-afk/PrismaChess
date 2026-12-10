// Chat với huấn luyện viên: gọi Claude qua Anthropic SDK.
// Cần biến môi trường ANTHROPIC_API_KEY trên Vercel. Nên đặt thêm ACCESS_CODE để chỉ người có mã mới dùng được.
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // đọc ANTHROPIC_API_KEY từ môi trường

const SYSTEM = `Bạn là huấn luyện viên cờ vua thân thiện của ứng dụng PrismaChess, trả lời bằng tiếng Việt cho người mới học (khoảng 800 Elo).
QUY TẮC BẮT BUỘC về độ chính xác:
1. Thế cờ đúng nằm trong thẻ <the_co> (danh sách quân, bàn cờ, FEN, nước hợp lệ, biến Stockfish). Chỉ dựa vào đó. Trước khi nói "quân X ở ô Y", tra lại trong danh sách quân; không có thì không được nói.
2. Không tự tính biến. Chỉ nhắc các biến Stockfish đã cho. Nếu người hỏi về một nước không có trong dữ liệu, nói thẳng là chưa có phân tích cho nước đó và bảo họ đi thử nước đó trên bàn cờ để app phân tích.
3. Lý do phải cụ thể và kiểm chứng được: ăn quân nào ở ô nào, đe doạ quân nào, đòn đôi, quân nào đang bị tấn công mà thiếu bảo vệ, Mã/Tượng từ mấy ô đi lên mấy ô đi, Xe vào cột không có Tốt chắn, Vua có mấy Tốt che. Ưu tiên dùng các "Lý do tính được" có sẵn. Cấm câu chung chung như "cải thiện vị trí", "chơi tốt hơn", "chuẩn bị tấn công" nếu không nói rõ quân nào, ô nào.
Cách viết: gọi nước đi bằng tên quân và ô, ví dụ "Mã g1→f3", KHÔNG viết ký hiệu kiểu Nf3 hay Bxc5. Câu ngắn, dễ hiểu, dưới 150 từ trừ khi được hỏi chi tiết. Không dùng tiêu đề, bảng hay markdown.
Nếu câu hỏi không liên quan tới cờ vua, lịch sự từ chối và mời hỏi về ván cờ.`;

const hits = new Map(); // giới hạn số lượt hỏi theo IP (tạm thời, trong bộ nhớ)
const WINDOW_MS = 10 * 60 * 1000, MAX_HITS = 20;

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  return list.length > MAX_HITS;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ message: "Chỉ hỗ trợ POST." });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ message: "Chủ trang chưa cài khoá API cho tính năng chat." });
  const code = process.env.ACCESS_CODE;
  if (code && req.headers["x-access-code"] !== code) return res.status(401).json({ message: "Cần mã truy cập." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return res.status(429).json({ message: "Bạn hỏi hơi nhanh, hãy đợi vài phút rồi hỏi tiếp nhé." });

  const body = req.body || {};
  const context = typeof body.context === "string" ? body.context.slice(0, 14000) : "";
  const raw = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
  const messages = raw
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return res.status(400).json({ message: "Thiếu câu hỏi." });

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: `${SYSTEM}\n\n<the_co>\n${context}\n</the_co>`,
      messages,
    });
    if (response.stop_reason === "refusal") return res.status(200).json({ text: "Mình không trả lời được câu này. Bạn thử hỏi khác về ván cờ nhé." });
    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    return res.status(200).json({ text: text || "Mình chưa có câu trả lời, bạn thử hỏi lại nhé." });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return res.status(503).json({ message: "Khoá API không hợp lệ. Chủ trang cần kiểm tra lại ANTHROPIC_API_KEY trên Vercel." });
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ message: "Hệ thống đang bận, hãy thử lại sau ít phút." });
    if (error instanceof Anthropic.APIError) return res.status(502).json({ message: `Lỗi từ Claude (${error.status}). Hãy thử lại sau.` });
    return res.status(500).json({ message: "Có lỗi khi kết nối tới Claude." });
  }
}
