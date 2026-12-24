# ♞ PrismaChess · Phòng tập cờ vua

Phòng tập cờ vua tiếng Việt cho người mới: chơi với máy, được giải thích từng nước bằng lời dễ hiểu.

**[▶ Chơi thử tại prismachess.vercel.app](https://prismachess.vercel.app)** (chạy ngay trong trình duyệt, không cần cài đặt)

![Màn hình phân tích ván: bàn cờ, nước sai được đánh dấu và lời giải thích bên phải](docs/images/phan-tich-van.png)

## Tính năng

- **Chơi với máy:** 8 mức độ, Elo ước lượng từ khoảng 600 đến trên 2500.
- **Gợi ý dễ hiểu:** chỉ ra chỗ nguy hiểm và việc nên làm, kèm mũi tên trên bàn cờ.
- **Phân tích ván:** chấm từng nước, chỉ ra nước tốt hơn và cách đối thủ trừng phạt nước sai. Lấy ván từ chess.com, lichess hoặc dán PGN.
- **Giảng cả ván:** tự chạy lại ván đấu, dừng ở những chỗ quan trọng để giải thích, có thể đọc thành tiếng.

| Gợi ý khi đang chơi | Giảng cả ván |
| --- | --- |
| ![Gợi ý nguy hiểm và nên làm, kèm mũi tên](docs/images/goi-y.png) | ![Bài giảng chỉ ra nước nên đi](docs/images/giang-ca-van.png) |

Ngoài ra còn có tab **Học với Claude**: bày thế cờ tự do rồi chạy bài giảng do Claude soạn ngay trên bàn cờ.

## Bắt đầu nhanh

1. Mở [trang chơi](https://prismachess.vercel.app), bấm **Ván mới** và chọn độ mạnh của máy.
2. Khi bí, bấm **Gợi ý** để xem nguy hiểm và nước nên đi.
3. Chơi xong, bấm **Phân tích**, rồi **Giảng cả ván** để xem lại chỗ sai.

## Dành cho người phát triển

Trang tĩnh (HTML + JavaScript), không có bước build. Stockfish chạy ngay trong trình duyệt.

```bash
python3 -m http.server 8000
# mở http://localhost:8000
```

Cách này chạy được mọi thứ trừ hai API trong thư mục `api/`, vốn cần Vercel.

| Tệp | Vai trò |
| --- | --- |
| `index.html` | Toàn bộ giao diện và logic của app |
| `chess.js` | Luật cờ |
| `stockfish.js` | Máy cờ |
| `api/games.js` | Lấy ván từ chess.com và lichess, không cần cấu hình |
| `api/chat.js` | Chat hỏi đáp với Claude, không bắt buộc |

**Triển khai:** import repo vào Vercel, không cần chọn framework.

**Bật chat hỏi đáp:** chat chỉ hoạt động khi có khoá API. Thêm các biến sau trong Vercel → Settings → Environment Variables:

| Biến | Ý nghĩa |
| --- | --- |
| `ANTHROPIC_API_KEY` | Khoá API của Anthropic (có tính phí) |
| `ACCESS_CODE` | Nên có: chỉ người biết mã này mới dùng được chat |

## Giấy phép và ghi công

PrismaChess dùng giấy phép [GPL-3.0](LICENSE). Các thành phần của bên thứ ba:

- [Stockfish.js](https://github.com/niklasf/stockfish.js) 10.0.2, GPL-3.0
- [chess.js](https://github.com/jhlywa/chess.js) 0.10.3, BSD-2-Clause
- Bộ quân cờ "cburnett" của Colin M. L. Burnett, GPL, lấy từ gói chessground
