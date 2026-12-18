# Báo cáo kiểm thử hệ thống Simlab — 16/12/2026

Phạm vi: bản production chạy tại `http://127.0.0.1:3000`, kiểm thử tự động và thao tác thật qua trình duyệt. Các tài khoản, lớp và bài tập phục vụ kiểm thử được tạo riêng, sau đó xóa; không dùng bài làm của học sinh thật để thử AI.

## Hướng dẫn sử dụng và ghi nhớ

- Có 45 bộ hướng dẫn riêng cho trang chủ, Hóa học, từng bài Vật lý 2D, ba chế độ Sinh học, phòng 3D, kết nối/điều khiển điện thoại, luyện tập và các phần của giáo viên/học sinh.
- Mỗi bước có hình minh họa, nút quay lại, tiếp tục, hoàn thành và bỏ qua. Các phần chưa hiển thị trên màn hình nhỏ được bỏ qua để không trỏ vào vùng bị ẩn.
- Chỉ ghi nhận khi hoàn thành hoặc bỏ qua/đóng. Mở hướng dẫn rồi đổi trang không bị coi là đã hoàn thành.
- Đã thử bỏ qua → tải lại; hoàn thành → đóng tab → mở lại; đóng bằng Escape → tải lại. Hướng dẫn không tự chạy lại.
- Nút **Hướng dẫn** vẫn mở lại được sau khi đã hoàn thành/bỏ qua, kể cả ở màn hình điện thoại.
- Đã thử đổi tài khoản học sinh/giáo viên và đăng xuất/đăng nhập lại: người mới có hướng dẫn riêng, tài khoản đã hoàn thành không bị hiện lại phần đó.
- Trong ván luyện tập có tính giờ, mở hướng dẫn sẽ tạm dừng đồng hồ. Đã quan sát thời gian giữ nguyên ở 60 giây khi hướng dẫn đang mở.

**Cách lưu:** localStorage, tách theo ID tài khoản và ID hướng dẫn; khách có vùng nhớ riêng. Trạng thái được giữ khi đóng/mở trang, tải lại hoặc đăng xuất rồi đăng nhập lại trên cùng trình duyệt. Chưa đồng bộ hướng dẫn giữa các thiết bị/trình duyệt; xóa dữ liệu trình duyệt hoặc đóng toàn bộ phiên ẩn danh sẽ làm mất bản lưu cục bộ.

## Kiểm thử trên trình duyệt

| Phần | Kết quả quan sát |
|---|---|
| Hóa học 2D | Chọn NaCl + AgNO₃, xác nhận an toàn, hiện đúng kết tủa trắng và phương trình. Thử Mg + HCl trong bài được giao, hiện phương trình và khí H₂. |
| Kết quả và video | Khung kết quả giữ đủ chiều cao, không bị flex ép còn một đường viền. Nút video mở được; video đối chiếu tải metadata, `readyState = 4`, độ rộng 1280, không có lỗi media. |
| Vật lý 2D | Mở đủ 20/20 bàn, có hình và số đo hợp lệ. Thử nhập thông số ở 15 bàn. Riêng mạch điện: đóng công tắc cho I = 0,80 A và công suất đèn 3,20 W; ghi được một lần đo vào sổ. |
| Vật lý 3D | Mở đủ 10/10 mô hình, thử thông số, không thấy số NaN/Infinity. Con lắc chạy được, số đo cập nhật và ghi được vào sổ. |
| Sinh học tế bào | Tải đủ 8/8 mẫu, có canvas và danh sách 5–8 cấu trúc tùy mẫu. Thử chọn cấu trúc trong danh sách. |
| Giải phẫu toàn thân | Tải 541 cấu trúc mặc định từ 15 gói dữ liệu. Thử mặt trước/sau, phân tách và thu về; hai bảng chọn/thông tin mở sẵn trên máy tính. |
| Cơ quan | Tải đủ 9/9 mô hình. Mỗi mô hình được thử chọn cấu trúc, hiện trạng thái đang chọn và lời giải thích. |
| Phòng Hóa học 3D | Phòng được vẽ với dụng cụ; thử rót CuSO₄, cốc tăng từ 0% lên 60%. Kiểm tra nút góc nhìn, bảng ký hiệu tay và cửa sổ ghép điện thoại. |
| Luyện tập | Đăng nhập, bắt đầu ván, mở/đóng hướng dẫn, ghép đúng `Cl₂ + 2NaBr → 2NaCl + Br₂`, số ghép đúng tăng lên 1/5. Rời ván trước khi kết thúc để không đưa điểm thử lên bảng xếp hạng. |
| Điện thoại qua hai trang | Mở đúng liên kết ghép do lab tạo, trạng thái báo máy tính đang nhận điều khiển. Bảng chạm nhận góc −70°/+70°; không giữ nút cho phép thì cốc vẫn 0%, không tự rót. Ngắt kết nối và trả góc về 0°. |
| Màn hình nhỏ | Kiểm tra 390 × 844: hướng dẫn nằm trong màn hình, nút trợ giúp mở được, thanh đầu trang điện thoại không còn ép tiêu đề thành nhiều dòng. |

## Luồng lớp học đầu cuối

Đã dùng hai tài khoản kiểm thử độc lập để thực hiện:

1. Đăng ký và đăng nhập giáo viên.
2. Hoàn thành hướng dẫn, tạo một lớp Hóa học khối 10.
3. Giao bài thực hành Mg + HCl cho lớp đó.
4. Đăng nhập học sinh, tham gia bằng mã lớp và nhận đúng bài.
5. Mở lab từ bài được giao, quan sát phản ứng, trả lời ba câu và nộp bài.
6. Học sinh thấy **3/3 câu đúng, 10/10 điểm** trong kết quả học tập.
7. Đăng nhập lại giáo viên, chọn bài trong báo cáo: thấy đúng học sinh, trạng thái đã nộp, **10,0 điểm và 3/3**.
8. Xuất được CSV; mở được phân tích bài nộp bằng AI.
9. Kiểm tra trực tiếp CSDL: có đúng lớp, bài tập, thành viên và bài nộp của lượt thử.
10. Đăng xuất tài khoản thử và xóa cả hai tài khoản cùng dữ liệu phụ thuộc. Xác nhận không còn các ID thử trong users, classes, assignments, submissions, class_members, user_progress và activity; file chứa thông tin tài khoản thử cũng đã xóa.

Các trường bắt buộc ở đăng nhập và tham gia lớp từ chối để trống. Không tạo tài khoản mặc định có mật khẩu công khai trên CSDL thật.

## Các lệnh đã chạy

| Lệnh | Kết quả |
|---|---|
| `npm test` | Đạt toàn bộ suite: mô phỏng khoa học, cảm biến, bề mặt bàn tay, ký hiệu, ArUco, tương tác, gateway, giao diện bàn thực hành, Vật lý 2D, tài nguyên giải phẫu, video, trạng thái hướng dẫn, sự kiện đăng nhập và giới hạn thời gian AI. |
| `npm run validate` | Đạt: kiểm tra 98.700 cặp phản ứng theo bộ quy tắc, 141 mục hóa chất/dụng cụ và 29 thí nghiệm mẫu. |
| `npm run test:physics:http` | Đạt danh mục, đủ 20 URL bài học, tài nguyên CSS/JS/logo và 15 gói giải phẫu trên bản production. |
| `node scripts/test-remote-http.mjs` | Đạt: tạo/ghép phòng, HTTP/SSE, góc có dấu, nhả nút, thứ tự gói tin, dữ liệu cũ và phản hồi máy tính không làm mới nhầm cảm biến. |
| `npm run test:system:http -- --ai` | Đạt 11 trang chính, 404 cho trang không tồn tại, API từ chối dữ liệu thiếu, bảng xếp hạng, trợ giảng trả lời câu hỏi thử, TTS trả dữ liệu âm thanh và API chấm điểm trả JSON hợp lệ. |
| `npm run lint` | Không có lỗi; còn các cảnh báo cũ về ảnh và dependency của hook. |
| `npm run build` | Đạt kiểm tra TypeScript và build production. Còn cảnh báo đóng gói MediaPipe có sẵn. |

## Các lỗi đã sửa trong đợt này

- Cơ chế hướng dẫn trước đây không đồng nhất; Sinh học ghi đã xem ngay khi mở, còn nút hướng dẫn Hóa học không mở tour. Đã thay bằng cơ chế chung.
- Đăng nhập/đổi tài khoản trong cùng tab chưa thông báo ngay cho hệ thống hướng dẫn. Đã bổ sung sự kiện auth và test hồi quy.
- Cập nhật số liệu liên tục có thể dời lịch tự hiện hướng dẫn mãi. Đã đổi cách gom cập nhật để hướng dẫn vẫn chạy khi sẵn sàng.
- Khung kết quả Hóa học bị co lại gần 0px, làm nút video không bấm được. Đã giữ khung theo chiều cao nội dung và kiểm tra lại video thực tế.
- Thông báo nút tài khoản mẫu che mất nguyên nhân 404. Đã nói rõ tài khoản mẫu chưa được thiết lập.
- Bổ sung giới hạn thời gian cho từng lần gọi AI, tổng ngân sách thử model và tải âm thanh ngoài.
- Thanh đầu trang điện thoại bị xuống dòng ở 390px. Đã thu gọn và kiểm tra lại.

## Giới hạn và phần còn cần xác nhận

- **Hai tài khoản mẫu mặc định chưa tồn tại trong CSDL.** Nút mẫu hiện báo đúng nguyên nhân; đăng ký/đăng nhập tài khoản mới và luồng lớp học thật đã kiểm thử thành công.
- Chưa thử bằng **Android và iPhone thật**, chưa thực hiện bộ ký hiệu bằng **bàn tay trước webcam thật**, hoặc nhấc/nghiêng điện thoại thật trước webcam. Kiểm thử giao thức, toán cảm biến, bộ giải mã dấu và giao diện mô phỏng không thay thế các lượt thử phần cứng này.
- API AI/giọng nói đã kiểm tra bằng dữ liệu tổng hợp khi máy chủ được phép kết nối mạng. Không dùng kết quả đó để khẳng định mọi câu trả lời hoặc mọi nhận xét AI đều chính xác.
- Kiểm tra phản ứng xác nhận dữ liệu/quy tắc của bộ mô phỏng; không khẳng định tái tạo 100% điều kiện thí nghiệm ngoài đời.
