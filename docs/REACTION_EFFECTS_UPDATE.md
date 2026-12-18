# Video và hiệu ứng phản ứng — 17/12/2026

## Video: số lượng thực tế

Đợt này tải bổ sung **25 video**, khoảng **111 MB**, đưa thư viện từ 59 lên **84 tệp WebM**. Video mới lấy từ Wikimedia Commons với giấy phép CC BY hoặc CC BY-SA, lưu kèm tác giả, trang nguồn, giấy phép và checksum. Các bản bổ sung dùng bản WebM VP9 do Commons cung cấp để tránh phụ thuộc bộ giải mã Theora của video Ogg cũ.

**Chưa có video cho tất cả phản ứng.** Đối chiếu năm nhóm điều kiện, thư viện hiện gắn video cùng cặp chất cho **31/182 cặp** được bộ mô phỏng mô tả; **151 cặp còn thiếu**. Có video cùng cặp cũng chưa bảo đảm cùng nồng độ, trạng thái, lượng chất hoặc thuốc thử phụ. Có 6/14 trường hợp gia nhiệt có video.

- Thêm video cho Mg/Zn/Fe với HCl, Na/K với nước, CaO với nước, HCl với NaOH, CaCO₃ với HCl, CO₂ với nước vôi trong, iot với tinh bột, phức sắt–thiocyanat và các phản ứng cháy trong oxi.
- Tách nhãn **video cùng cặp**, **cùng cặp nhưng khác điều kiện** và **video tham khảo**. Video tham khảo không được tính vào độ phủ của cặp đang thực hành.
- Khi mở video tham khảo, không chèn phương trình của phản ứng khác đang nằm trên bàn vào video đó.
- Thư viện hiển thị số cặp đã gắn video và danh sách còn thiếu. Không lấy số 84 video để tuyên bố có video cho 84 hoặc mọi phản ứng.
- Sửa script tải cũ để lần chạy sau giữ lại video đã bổ sung, kể cả khi một lượt tải bị gián đoạn hoặc một nguồn bị lỗi.

[Bảng đối chiếu từng cặp và nguồn video](./REACTION_MEDIA_COVERAGE.md) được sinh từ `npm run audit:media`.

## Hiệu ứng 2D và 3D

Hai chế độ dùng chung mô hình quan sát trong `src/lib/reactionPresentation.ts`, gồm màu, cường độ, thời gian phát và thời gian chờ của từng hiệu ứng.

| Hiện tượng | Thay đổi |
|---|---|
| Bọt khí | 2D vẽ trong hệ tọa độ và vùng cắt của dụng cụ; 3D cho bọt nổi trong thể tích cốc và vỡ ở mặt thoáng. Dừng phát khi hết thời gian phản ứng. |
| Khí có màu | NO₂ dùng đám khí nâu đỏ, có hạt mềm và độ trong suốt, bay lên và khuếch tán. |
| Khí không màu | H₂, CO₂, SO₂, O₂… có nhãn giải thích; không tự vẽ chúng thành khói trắng. NO từ axit nitric loãng không bị vẽ nâu ngay khi sinh ra. |
| Kết tủa | Vẩn đục ban đầu, hạt hình thành và lắng; lớp cặn còn lại sau khi chuyển động kết thúc. |
| Màu dung dịch | Chuyển màu dần. Không lấy màu kết tủa làm màu toàn bộ dung dịch 3D, hoặc màu xám của kim loại làm màu dung dịch axit 2D. |
| Chất rắn tan | Giảm dần phần chất rắn minh họa; dùng màu chất rắn ban đầu. |
| Lửa | Lửa mềm có lõi sáng và màu theo dữ liệu: xanh cho lưu huỳnh/etanol, trắng cho magie, tím cho kali. Khói MgO phân biệt với khí không màu. |
| Ánh sáng và bùng áp | Ánh sáng lóe được tách khỏi xung áp suất. Không phát tiếng nổ cho mọi phản ứng cháy; không thêm tia lửa vào dung dịch chỉ thị hoặc phức sắt đỏ. |
| Vị trí và khả năng đọc | Bỏ canvas phủ cả màn hình, rung màn hình và confetti trong phản ứng Hóa học. Hiệu ứng bám dụng cụ; có chú giải, công thức và video đối chiếu. |
| Giảm chuyển động | Tôn trọng thiết lập giảm chuyển động của hệ điều hành, giữ lời giải thích và lớp cặn tĩnh. |

Thêm các nút điều kiện rõ ràng ở bàn 2D: nhiệt độ phòng, đun nóng, axit đặc, đặc + đun nóng, có mồi. Các phản ứng cần mồi/gia nhiệt không tự diễn ra khi chưa đủ điều kiện. Khi cần nung kim loại trước phản ứng với clo hoặc kích hoạt hỗn hợp hiđro–clo, mô hình chờ điều kiện thay vì tự phát lửa.

## Kiểm thử

- `npm test`: đạt các suite hồi quy hiện có và suite hiệu ứng mới.
- `npm run test:reactions`: kiểm tra 182 cặp ở năm nhóm điều kiện; giới hạn thời gian từng hiệu ứng, màu khí/lửa, kết tủa, không tạo lửa/khói/ánh lóe giả trong các ca đối chứng; render SVG trên cả ba loại dụng cụ.
- `npm run validate`: đạt ma trận 98.700 lượt kiểm tra, 141 mục hóa chất/dụng cụ và 29 bài mẫu.
- `npm run lint`: không có lỗi; còn các cảnh báo cũ của những thành phần khác.
- `npm run build`: kiểm tra TypeScript và build production; còn cảnh báo đóng gói MediaPipe có sẵn.
- `npm run test:media:http`: **84/84** tệp trả đúng kiểu WebM, đúng dung lượng, hỗ trợ yêu cầu byte-range và dữ liệu đầu tệp hợp lệ. Tệp cục bộ cũng được đối chiếu SHA-1.
- Trình duyệt thực tế: thực hiện Mg + HCl, thấy phương trình và liên kết video đúng cặp; mở video mới, đọc được `readyState = 4`, kích thước 854 × 481, bấm phát và xác nhận `paused = false`, thời gian phát tăng, không có lỗi media.

## Giới hạn còn lại

Kết nối công cụ trình duyệt bị ngắt trong lượt kiểm thử, nên **chưa hoàn tất xác nhận hình ảnh GPU của bản hiệu ứng 3D mới và kiểm tra giao diện điện thoại của đợt này**. Kiểm tra dữ liệu, SVG, TypeScript và HTTP không thay thế việc quan sát WebGL thực tế.

Mô hình hiện mô tả hiện tượng định tính và diễn tiến minh họa, chưa giải hệ động học phản ứng, truyền nhiệt, động lực học chất lưu hoặc áp suất phá hủy vật chứa. Vì vậy không khẳng định hiệu ứng, tốc độ hay cháy nổ giống ngoài đời 100%. Những cặp chưa có dữ liệu không được tự thêm phản ứng hay video gán sai.
