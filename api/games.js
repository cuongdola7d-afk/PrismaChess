// Lấy các ván gần đây của một tài khoản chess.com hoặc lichess (dữ liệu công khai).
const UA = { "User-Agent": "PrismaChess/1.0 (chess training app)" };

function fmt(g) { return g; }

async function chesscom(user) {
  const a = await fetch(`https://api.chess.com/pub/player/${user}/games/archives`, { headers: UA });
  if (a.status === 404) return { error: "Không tìm thấy tài khoản chess.com này." };
  if (!a.ok) return { error: "chess.com đang không phản hồi, thử lại sau." };
  const archives = ((await a.json()).archives || []).slice(-2).reverse();
  const out = [];
  for (const url of archives) {
    const r = await fetch(url, { headers: UA });
    if (!r.ok) continue;
    const games = ((await r.json()).games || []).filter((g) => g.pgn && g.rules === "chess");
    for (const g of games.reverse()) {
      out.push({
        pgn: g.pgn, url: g.url, end: (g.end_time || 0) * 1000, kind: g.time_class || "",
        white: g.white?.username || "Trắng", black: g.black?.username || "Đen",
        result: g.white?.result === "win" ? "1-0" : g.black?.result === "win" ? "0-1" : "½-½",
      });
      if (out.length >= 25) break;
    }
    if (out.length >= 25) break;
  }
  return { games: out };
}

async function lichess(user) {
  const r = await fetch(`https://lichess.org/api/games/user/${user}?max=25&pgnInJson=true&clocks=false&evals=false`, { headers: { ...UA, Accept: "application/x-ndjson" } });
  if (r.status === 404) return { error: "Không tìm thấy tài khoản lichess này." };
  if (!r.ok) return { error: "lichess đang không phản hồi, thử lại sau." };
  const games = (await r.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((g) => g.pgn && g.variant === "standard");
  return {
    games: games.map((g) => ({
      pgn: g.pgn, url: `https://lichess.org/${g.id}`, end: g.lastMoveAt || g.createdAt || 0, kind: g.speed || "",
      white: g.players?.white?.user?.name || (g.players?.white?.aiLevel ? `Máy lichess ${g.players.white.aiLevel}` : "Trắng"),
      black: g.players?.black?.user?.name || (g.players?.black?.aiLevel ? `Máy lichess ${g.players.black.aiLevel}` : "Đen"),
      result: g.winner === "white" ? "1-0" : g.winner === "black" ? "0-1" : "½-½",
    })),
  };
}

export default async function handler(req, res) {
  const user = String(req.query.user || "").trim().toLowerCase();
  const src = req.query.src === "lichess" ? "lichess" : "chesscom";
  if (!/^[a-z0-9_-]{2,30}$/.test(user)) return res.status(400).json({ error: "Tên tài khoản không hợp lệ." });
  try {
    const data = src === "lichess" ? await lichess(user) : await chesscom(user);
    res.setHeader("Cache-Control", "s-maxage=60");
    return res.status(data.error ? 404 : 200).json(data);
  } catch (e) {
    return res.status(502).json({ error: "Không lấy được dữ liệu, thử lại sau." });
  }
}
