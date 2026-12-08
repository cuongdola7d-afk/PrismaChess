# PrismaChess · Phòng tập cờ vua

Ứng dụng web luyện cờ vua bằng tiếng Việt:

- **Chơi với máy** (Stockfish 10) ở 8 mức độ, kèm Elo ước lượng từ ~600 đến 2500+.
- **Huấn luyện viên**: chấm từng nước (Tốt nhất / Tốt / Thiếu chính xác / Sai lầm / Sai lầm nghiêm trọng) và giải thích dễ hiểu, kèm mũi tên trên bàn cờ.
- **Phân tích ván**: dán PGN từ chess.com, lichess… để xem độ chính xác, biểu đồ diễn biến và lời giải thích từng nước.

Là trang tĩnh (HTML + JS), máy cờ chạy ngay trong trình duyệt. Triển khai: import repo này vào Vercel (không cần chọn framework, không cần lệnh build).

## Ghi công
- Stockfish.js 10.0.2 (GPL-3.0) — https://github.com/niklasf/stockfish.js
- chess.js 0.10.3 (BSD-2-Clause) — https://github.com/jhlywa/chess.js
- Bộ quân cờ "cburnett" của Colin M. L. Burnett (GPL), lấy từ gói chessground
