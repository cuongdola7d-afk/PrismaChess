// Chat với huấn luyện viên: gọi Claude qua Anthropic SDK.
// Cần biến môi trường ANTHROPIC_API_KEY trên Vercel. Nên đặt thêm ACCESS_CODE để chỉ người có mã mới dùng được.
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // đọc ANTHROPIC_API_KEY từ môi trường

const SYSTEM = `Bạn là huấn luyện viên cờ vua thân thiện của ứng dụng PrismaChess, trả lời bằng tiếng Việt cho người đang học cờ.
Thông tin về thế cờ, các nước đã đi và phân tích của máy Stockfish nằm trong thẻ <the_co>. Hãy dựa vào dữ liệu đó để trả lời; không bịa ra biến khác với dữ liệu, và nếu dữ liệu không đủ thì nói rõ.
Cách trả lời: câu ngắn, dễ hiểu, tránh thuật ngữ khó (nếu dùng thì giải thích). Mặc định dưới 150 từ, trừ khi người hỏi muốn chi tiết. Khi nhắc tới nước đi, ghi ký hiệu chuẩn và nói rõ quân nào (N là Mã, B là Tượng, R là Xe, Q là Hậu, K là Vua). Không dùng tiêu đề, bảng hay định dạng markdown.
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
  const context = typeof body.context === "string" ? body.context.slice(0, 6000) : "";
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
