# Giao diện và kiểm thử SimLab

Ngày thực hiện: 14/12/2026.

## Phạm vi sau khi điều chỉnh theo phản hồi

- Chỉ áp dụng giao diện doanh nghiệp mới cho đăng nhập, không gian giáo viên/học sinh, quản lý lớp, giao bài, làm bài và xem điểm.
- Trang chủ đã khôi phục đúng nội dung có sẵn trước khi làm lại: chọn môn, liên kết lab 2D/3D, bốn tab dùng thử tương tác, điều khiển bằng chuột/tay/điện thoại và lối vào cho giáo viên.
- Các phòng thực hành, phần giải phẫu/tế bào, đấu trường phương trình, cảm biến điện thoại, trợ giảng và thanh điều hướng công khai được khôi phục. Không dùng trang quản lý lớp làm trang chủ.
- LMS dùng `WorkspaceNavbar` riêng. Typography và quy tắc CSS cơ bản được giới hạn trong khu vực LMS để không thay giao diện toàn bộ website.
- Các sửa lỗi độc lập về mô phỏng khoa học, bài giao và nhận diện tay được giữ lại. Tài liệu dưới đây ghi cả kiểm thử trước và sau khi điều chỉnh phạm vi.

## Sửa hành vi

- Khôi phục đường dẫn thí nghiệm và mã bài giao; bài đã nộp mở ở chế độ xem lại, giữ đáp án.
- Nhật ký phân biệt việc mở mẫu/thiết lập tự động với thao tác thực hành.
- Con lắc dùng tích phân RK4 và bước nhỏ; mạch điện và thấu kính dùng hàm tính riêng. Tia ló, ảnh ảo và trường hợp vật ở tiêu điểm được xử lý rõ ràng.
- Danh mục tủ hóa chất dùng 127 chất thực, giữ nước/oxit/khí và loại các bản ghi dụng cụ. Đối soát tài nguyên Sinh học riêng với hóa chất.
- Hand tracking sửa thời gian ổn định cử chỉ ở 60 FPS, ngưỡng theo kích thước bàn tay, hysteresis khi nắm/thả/rót, trạng thái riêng cho từng phiên và dừng rót khi mất tay.
- Camera mặc định tắt, giải phóng stream/model khi dừng, hủy tác vụ khởi tạo muộn, xử lý mất thiết bị/khung hình và giữ video khi thu gọn giao diện.
- Tủ hóa chất hỗ trợ bàn phím, giữ/khôi phục focus và sửa tham chiếu texture cũ trong FBX ghế.

## Kiểm tra tự động

```sh
npm test
npm run validate
npm run typecheck
npm run lint
npm run build
```

- 14 ca hồi quy: tính độc lập trạng thái tay, thay đổi khoảng cách camera, nắm ở 60 FPS, rót/mất tay, thả, hai tay/khung hình sai, bảo toàn năng lượng và lực cản con lắc, định luật Ohm, thấu kính thật/ảo/tiêu điểm, danh mục chất, sản phẩm nước, đường dẫn bài học và điểm số.
- Validator đối soát 19.460 cặp, 140 bản ghi hóa chất/dụng cụ và 29 thí nghiệm; kiểm tra sản phẩm, câu hỏi và tài nguyên mô hình liên quan.
- Lint còn cảnh báo dependency hook/ảnh trong các thành phần hiện hữu; không coi lint pass là không có cảnh báo.
- Build production thành công; bundler còn cảnh báo dynamic dependency từ gói MediaPipe. Next.js cũng khuyến nghị cài `sharp` để tối ưu ảnh production.

## Kiểm tra trong trình duyệt

Đã chạy trên backend giả lập REST ở loopback, dữ liệu tách khỏi Supabase thật:

1. Giáo viên đăng nhập, tạo lớp, lọc thí nghiệm theo môn/khối, giao câu hỏi tùy chỉnh và từ chối hạn nộp trong quá khứ.
2. Học sinh thử mã lớp sai, tham gia bằng mã đúng, mở bài, nộp đáp án, xem lại bài 10/10 với đáp án bị khóa.
3. Giáo viên xem kết quả gồm học sinh chưa nộp, đọc nhật ký thiết lập tự động và tải CSV.
4. Kiểm tra bố cục desktop và màn hình 390 × 844: tab môn học, bảng dạng thẻ, form, modal, không tràn ngang toàn trang.
5. Tương tác con lắc, mạch điện và thấu kính; ảnh ảo và trường hợp tại tiêu điểm. Mô hình tế bào thực vật, tim và chuyển môn trong phòng 3D.
6. Tủ hóa chất lọc nước/oxit và đưa nước cất lên bàn; camera mặc định tắt, video vẫn tồn tại khi thu gọn.
7. Trước khi điều chỉnh phạm vi, trên bản production: tìm nước cất không dấu, chọn bằng Enter và kiểm tra focus quay về nút mở tủ, không có lỗi console trong lần kiểm tra này. Sau đó đưa camera/điện thoại/trợ giảng vào hàng footer riêng và kiểm tra lại desktop, Hóa/Lý 3D ở 390 × 844 để nút rót không bị che.

## Kiểm tra lại sau khi khôi phục phạm vi

- `npm run typecheck`, 14 ca hồi quy và validator 19.460 cặp đã qua sau khi khôi phục các thành phần công khai.
- Bản production kiểm thử build thành công; 10 trang `/`, `/lab`, `/physics`, `/biology`, `/lab/3d`, `/minigame`, `/remote`, `/login`, `/dashboard/teacher`, `/dashboard/student` trả HTTP 200. Cú pháp của 59 chunk JavaScript production hợp lệ.
- Trang chủ được xác nhận có lại bốn tab dùng thử, liên kết môn 2D/3D và các cách điều khiển trong DOM. Phiên trình duyệt bị mất kết nối trước khi rà lại đầy đủ tương tác trên bản production cuối; kiểm tra HTTP/cú pháp không thay thế kiểm thử thao tác UI.
- Các luồng giao–nộp–chấm bài ở mục trước đã chạy trên dữ liệu REST giả lập trong lần kiểm tra trước; không báo là đã chạy lại trọn vẹn sau điều chỉnh phạm vi.

## Giới hạn kiểm thử

Chưa thử bằng webcam và bàn tay thật. Các ca cử chỉ tự động dùng landmark tổng hợp, không thay thế đo độ ổn định nhận diện trong nhiều điều kiện ánh sáng/camera. Không gọi API trợ giảng AI hay ghi dữ liệu kiểm thử vào Supabase thật. Các chức năng kết nối điện thoại cần kiểm thử thêm bằng hai thiết bị thật.

Thay đổi nằm trong workspace; chưa triển khai lên máy chủ công khai.


## Trang chủ mới — phản hồi ngày 15/12/2026

Theo yêu cầu làm trang chủ có cá tính và nhiều chuyển động hơn, chỉ thay trang chủ và component dùng thử `EnterpriseLabShowcase`; không thay lại các phòng lab hay LMS.

- Bố cục sáng ấm, kiểu chữ lớn kết hợp serif, các minh họa khoa học riêng, hiệu ứng xuất hiện khi cuộn, hover và ba cách điều khiển.
- Bàn dùng thử chuyển sang Three.js thực: thủy tinh, dung dịch, kết tủa, ánh sáng, bóng và thao tác xoay. Không tải mô hình/font/environment từ CDN.
- Timeline rót có nâng bình, nghiêng, truyền chất lỏng và đặt xuống. Miệng bình/luồng rót dùng cùng hệ tọa độ. Trạng thái đầu chưa phản ứng, trạng thái cuối dừng rót.
- Nồng độ 0,2–1 M với mẫu CuSO₄ 20 mL và NaOH 40 mL 1 M. Khối lượng Cu(OH)₂ tính theo lượng chất đã truyền và giới hạn chất phản ứng.
- Thấu kính xử lý ảnh thật/ảo/vô cực; không ép một ảnh ngoài khung nhìn vào vị trí sai. Tế bào có lựa chọn bào quan; tab điện thoại ghi rõ là mô hình thử góc, có liên kết kết nối thiết bị thật.
- Camera mặc định không bật. Trải nghiệm có tạm dừng/chạy lại, theo `prefers-reduced-motion`, dừng vòng render liên tục khi khuất màn hình. Chỉ tự chạy lần đầu sau khi mô hình sẵn sàng.
- Mọi selector CSS mới được giới hạn dưới `.home-page` (ngoại lệ có điều kiện `body:has(.home-page)` cho nút trợ giảng), bảo vệ lớp học khi chuyển trang.
- Bổ sung hai ca kiểm tra hồi quy: định lượng kết tủa/đầu-cuối timeline và luồng rót phải nằm trong lòng cốc trong toàn bộ giai đoạn rót.
- Kết nối browser-pane không khả dụng; Chrome native cũng không kích hoạt được cửa sổ để kiểm tra. Không khẳng định đã kiểm tra trực quan bản render cuối.


## Sửa font và lối bắt đầu theo đối tượng — 15/12/2026

- Dùng Be Vietnam Pro 5.3.1, SIL OFL 1.1, tự lưu 12 file WOFF2 gồm Latin, Latin mở rộng và tiếng Việt ở độ đậm 400/500/600/700. CSS dùng tên riêng `SimLab Sans` để không thay font các phòng lab hay LMS. Giấy phép ở `public/fonts/simlab-sans/OFL.txt`.
- Bỏ kiểu chữ Georgia nghiêng ở tiêu đề, chuẩn hóa văn bản về NFC; kiểm tra cmap bằng fontTools xác nhận đủ bảng chữ tiếng Việt ở cả bốn độ đậm. Đo độ rộng chữ bằng metrics font để điều chỉnh tiêu đề ở màn hình nhỏ.
- Thêm lựa chọn học sinh/giáo viên. Học sinh mở thẳng thí nghiệm kết tủa có hướng dẫn, không cần đăng nhập; đường vào lớp học riêng. Giáo viên có đường đăng nhập/giao bài và tạo tài khoản rõ ràng. Nếu chọn vai trò khác tài khoản hiện tại, nút đổi tài khoản nói rõ việc chuyển sang đăng nhập.
- Thêm liên kết Hóa/Lý/Sinh ngay dưới nút bắt đầu; không bắt người dùng cuộn tìm phòng thực hành. Nút có chiều cao tối thiểu 44 px ở các thao tác chính.
- Tăng tương phản chữ phụ/hướng dẫn/thông số; màu chữ phụ mới đạt tối thiểu 4,61:1 trên các nền sáng được sử dụng, thay cho nhiều nhãn trước đó chỉ khoảng 3:1.
- Phần dùng thử không tự rót sau khi tải. Người dùng bấm Chạy thử, có trạng thái chuẩn bị/tạm dừng/kết thúc và ba bước hướng dẫn. Giữ đủ bốn tab và các liên kết lab.
- Lint tệp thay đổi và TypeScript đã qua; 16 kiểm tra hồi quy, validator 19.460 cặp đã qua. Build production thành công, 11 đường vào chính trả HTTP 200; 12 file font được tải đúng định dạng WOFF2.
- Browser-pane không kết nối được, nhưng cuối phiên đã kiểm tra trực tiếp bằng Chrome native: desktop 1529 × 820 và chế độ iPhone SE 375 × 667. Xác nhận dấu tiếng Việt, chuyển học sinh/giáo viên, các nút bắt đầu, menu mobile đủ đường dẫn và thí nghiệm hóa học chạy từ trạng thái chờ đến kết thúc (60 mL, 1,95 g ở 1 M).
- Console có lỗi từ extension Chrome và cảnh báo của Three.js; không quy chúng thành lỗi JavaScript của ứng dụng. Sửa đường dẫn favicon không tồn tại sang icon SVG sẵn có. Lần kiểm tra này chưa chạy lại trọn vẹn các luồng lớp học, webcam hay thiết bị điện thoại thật.

## Phòng thực hành 3D — lần nâng cấp 15/12/2026

- Giữ các khu Hóa/Lý/Sinh, LMS và các đường vào 2D. `/lab/3d` có danh mục theo môn, tìm không dấu, lọc chủ đề; chọn một hoạt động trước khi mở bàn thực hành. Không còn dock chứa đồng thời nhiều thí nghiệm chồng lên canvas.
- Không gian thực hành dùng font tự lưu và nền sáng. Canvas, nút thực hành, số đo và bảng thiết lập/hướng dẫn/sổ đo nằm ở các vùng riêng; có bố cục cho màn hình nhỏ.
- Vật lý có 10 bàn: con lắc, lò xo, ném xiên, mặt phẳng nghiêng, va chạm, mạch DC, thấu kính, khúc xạ/phản xạ toàn phần, sóng dừng, lực đẩy Archimedes. Mỗi bài có câu hỏi nghiên cứu, giả thiết, công thức, đơn vị, nguồn OpenStax, các thông số và số đo. Sổ đo tối đa 100 dòng, CSV có thông số của từng lần đo. Sổ hiện chỉ tồn tại trong phiên đang mở.
- Dụng cụ vật lý được dựng bằng geometry và vật liệu PBR: giá đỡ, kẹp, con lắc đồng, lò xo, ray xe, nguồn/mạch, kính và bể chất lỏng. Đây là mô hình giáo dục theo tỉ lệ hiển thị, chưa phải bộ tài sản photoreal từ quét vật thể.
- Hóa học thay hình khối cũ trên bàn bằng bình/cốc thủy tinh có thành trong ngoài, vai lọ, ren cổ, đáy kính, miệng cốc có mỏ rót, vạch chia và nhãn cong. Chất lỏng giữ mặt phẳng ngang theo trọng lực khi nghiêng; hình dạng mặt cắt được tính lại theo lượng chứa. Bổ sung khay thực hành, giá ống nghiệm, nắp lọ có rãnh, đũa khuấy và kính đồng hồ.
- Tủ đóng mặc định. Góc cửa hội tụ theo thời gian thực, không vượt đích khi frame đầu bị trễ. Sửa lỗi nhánh điều khiển điện thoại hủy chuyển động rót tự động mỗi frame. Timeline rót có nâng–nghiêng–truyền–đặt lại, có khóa thao tác trùng và hủy timer khi làm sạch/rời trang.
- Sau phản ứng, cốc được ghi là hỗn hợp, không gắn tên riêng của chất vừa thêm. Kết tủa nằm trong cốc thay cho hạt vuông trôi ra ngoài; bỏ vòng xoáy trang trí màu cam. Hóa học tự do hiện minh họa hiện tượng theo cặp chất, chưa giải lượng dư/nồng độ/cân bằng hỗn hợp nhiều chất; mức chứa % không phải mL thực nghiệm.
- Sinh học giữ các tài sản GLB giải phẫu chi tiết đang có; thay bảng chú giải tối bằng nền sáng và chữ tương phản, bỏ HUD tay trùng lặp khi camera chưa bật, gọn chọn mẫu tế bào vào một ô chọn. Chỉnh khung nhìn tế bào/cơ quan và bỏ hiệu ứng phát sáng mặc định.
- Cô Mai mặc định thu gọn. Cửa sổ có tay nắm kéo, hỗ trợ mũi tên/Home, giới hạn trong viewport khi đổi kích thước. Ẩn launcher AI toàn cục trùng trên trang lab. Không gọi API AI/TTS trong kiểm thử.
- Camera mặc định tắt. Đăng ký đọc trạng thái cảm biến không tự bật phần cứng. Bỏ tín hiệu orientation rỗng và sửa thao tác tắt giả lập rót về góc 0. Điều khiển tay có nắm/cầm/thả, giữ ý định rót và thao tác trỏ; dữ liệu tổng hợp đã được kiểm tra, webcam/hai thiết bị thật chưa được xác nhận.
- Thay EnvironmentPortal của các bàn mới bằng environment HDR sinh cục bộ, xử lý lỗi kết xuất quan sát được khi đổi kích thước canvas. Tệp GLB giải phẫu cũ vẫn được dùng; không tải tài sản không rõ giấy phép từ ngoài.

### Bằng chứng kiểm tra trong lần này

- 30 ca hồi quy đã qua: nhận diện tay ổn định theo thời gian, ngắt khi mất tracking, tách hai tay; bảo toàn năng lượng, động lượng, định luật Ohm, quang học, Snell/TIR, sóng và Archimedes; cửa tủ không overshoot; quỹ đạo miệng bình khi rót; giới hạn vị trí trợ giảng; đọc trạng thái không tự bật cảm biến.
- Validator đã qua 19.460 cặp, 140 mục hóa chất/dụng cụ và 29 thí nghiệm mẫu.
- Kiểm tra trực tiếp Chrome native: chọn NaOH từ tủ 127 chất, rót CuSO4 rồi NaOH và hiện phương trình Cu(OH)2; làm sạch trong khi rót không sinh nội dung cốc muộn; con lắc chạy/dừng/tiếp tục và ghi sổ; kiểm tra khung nhìn mạch điện/thấu kính/tế bào/tim.
- Kiểm tra ở 375 × 667: hai dụng cụ trong khung nhìn, nút thực hành không bị dock cũ che, mở/kéo cửa sổ cô Mai trong viewport. Đã quan sát download CSV được khởi tạo, chưa xác nhận tệp được lưu ở thư mục nào của Chrome.
- Lỗi EnvironmentPortal của ứng dụng đã được quan sát và thay nguồn environment. Console còn cảnh báo tương thích Three.js và lỗi `rateUs.js` từ extension Chrome; không gộp các lỗi extension này thành lỗi ứng dụng.
- Chưa chạy lại trọn vẹn luồng giao/nộp/chấm bài sau lần sửa 3D. Không tạo dữ liệu kiểm thử trên Supabase thật, không triển khai công khai.

### Kiểm tra production và sửa khung nhìn cuối

- Build production đã qua; 11 đường vào chính trả HTTP 200. Build có cảnh báo dynamic dependency từ MediaPipe; lint chạy riêng không có error, còn các cảnh báo effect dependency/ảnh trong các viewer cũ.
- Đã mở trực tiếp đủ 10 mô hình vật lý và ba khu Sinh học trong Chrome. Kiểm tra nhập chiết suất 1,5 → 1, góc tới 60°: kết quả phản xạ toàn phần và góc giới hạn 41,81°. Kiểm tra production CuSO4 + NaOH: phương trình và nhãn hỗn hợp sau phản ứng đúng.
- Sửa thêm lỗi chữ “Có kết quả” dính liên kết phân tích, thanh công cụ atlas che chân, thanh ray ra ngoài khung và thiếu đoạn nối giá lực kế. Tia quang học dừng tại màn hứng hoặc mặt bàn.
- Thay ước lượng camera riêng từng bàn bằng phép khớp bounding box thực vào frustum theo chiều sâu và tỷ lệ viewport; thêm ca chiếu 8 góc vào khung ở bốn tỷ lệ màn hình. Tổng kiểm tra hồi quy hiện tại: 31 ca đã qua.
- Kiểm tra bản cuối: tìm “mach” không dấu còn đúng một bài mạch điện; chọn từ danh mục mở đúng bàn; Song song cho 24 Ω / 0,250 A và Ngắt mạch cho 0 A. Nút mở cô Mai trên header hoạt động sau khi bỏ launcher che điều khiển. Đã đóng popup và để bàn thực hành sẵn sàng.
- Server production cuối đang chạy ở cổng 3000. 31 kiểm tra hồi quy và build production cuối đã qua, 11 route chính được kiểm tra lại HTTP 200. Việc ghép điện thoại qua mạng nội bộ vẫn cần xác nhận bằng hai thiết bị thật.

## Dựng lại không gian phòng Hóa học — phản hồi tiếp theo 15/12/2026

- Thay nền và bàn đơn lẻ bằng phòng có sàn gạch, trần, đèn, cửa sổ và rèm, dãy tủ ngăn kéo, tủ hóa chất kính, tủ hút có ống dẫn, bồn rửa, khu phơi dụng cụ và tủ đựng thủy tinh. Bàn trung tâm có cân điện tử, máy khuấy từ, bộ buret/giá kẹp, giá ống nghiệm, micropipette, bình rửa, đũa thủy tinh, kính đồng hồ và khay thực hành; phía sau có kính hiển vi, máy ly tâm và thiết bị an toàn.
- Vùng 3D chiếm phần chiều cao còn lại của màn hình thay cho khung cố định nhỏ. Bỏ tiêu đề/bước thao tác lớn lặp lại; bảng dụng cụ và hướng dẫn đóng mặc định, chỉ mở khi cần. Màn hình nhỏ dùng bảng nổi có nút đóng riêng; các nút góc nhìn vẫn hiện đủ.
- Có ba góc nhìn Bàn thực hành / Cận cảnh / Toàn phòng, chuyển mềm và tôn trọng giảm chuyển động của hệ điều hành; nút đặt lại góc nhìn, mở rộng vùng 3D và phím Esc để thoát mở rộng. Camera được giới hạn khoảng cách/góc xoay và vị trí trong phòng, thay cho khả năng thu nhỏ đến mức thấy toàn bộ cảnh từ bên ngoài như ảnh phản hồi. Nút Rót tự đưa về góc thao tác gần.
- Hai dụng cụ chính và bộ phản ứng hiện có vẫn được dùng; không thay bộ chọn 127 hóa chất, điều khiển tay/điện thoại hay các đường vào Vật lý, Sinh học, lớp học. Thiết bị nền có thể chọn để đọc cấu tạo/công dụng; cân, máy gia nhiệt và buret hiện là mô hình tham khảo, chưa mô phỏng phép cân, động học nhiệt hay chuẩn độ định lượng.
- Cửa kính tủ dùng damping có giới hạn, đóng sẵn khi tải. Phòng được memo hóa để không dựng lại toàn bộ chi tiết theo từng frame rót. Vật liệu và texture sàn được sinh cục bộ; không dùng tài sản quét vật thể hay tải model ngoài, không mô tả kết quả là photoreal.
- 32 kiểm tra hồi quy, TypeScript và lint các tệp thay đổi đã qua. Ca mới chiếu giới hạn hai dụng cụ vào camera ở năm tỷ lệ màn hình và kiểm tra giới hạn vị trí camera. Kiểm tra Chrome native tại desktop và iPhone SE 375 × 667: ba góc nhìn, mở/đóng bảng dụng cụ, chọn cân để đọc chi tiết, rót vào cốc, mở rộng/thoát bằng Esc. Không coi kiểm tra mô phỏng màn hình là kiểm tra điện thoại/camera thật.
- Console trong phiên phát triển có cảnh báo Three.js, mất context do hot refresh và lỗi `rateUs.js` từ extension trình duyệt. Không ghi nhận lại lỗi EnvironmentPortal của ứng dụng trong lần quan sát này. Không gọi API AI/TTS hay ghi dữ liệu vào Supabase thật.
- Build production cuối đã qua, có cảnh báo dynamic dependency của MediaPipe. 11 route chính trả HTTP 200. Kiểm tra trực tiếp lại trên production: rót CuSO4, chọn NaOH từ tủ, rót lần hai có phương trình `2NaOH + CuSO₄ → Cu(OH)₂↓ + Na₂SO₄` và nhãn hỗn hợp; xoay phòng, đặt lại góc nhìn, mở rộng/thoát bằng Esc và làm sạch đều hoạt động. Server production được để chạy ở cổng 3000; tab kiểm thử đang ở góc Toàn phòng để xem bố trí mới.

## Điều khiển điện thoại, cử chỉ và va chạm với bàn — 15/12/2026

- Góc Toàn phòng khớp đường bao thật của sàn/tường/tủ vào frustum theo tỷ lệ màn hình, không dùng một vị trí camera cố định. Trần và tường gần được mở trong chế độ nhìn bố trí; hai góc thao tác vẫn ở trong phòng. Ca hồi quy kiểm tra không cắt biên và không thu nhỏ cảnh đến mức lãng phí canvas.
- Tìm được ba nguồn gây rót nhầm: lấy trị tuyệt đối của roll rồi xử lý cả trái/phải thành rót sang phải; tự đưa bình theo quỹ đạo về cốc; nắm tay ở xa cũng kích hoạt một lần rót tự động. Bỏ các nhánh này. Góc điện thoại được hiệu chuẩn bằng quaternion theo tư thế ban đầu và hướng màn hình, giữ dấu trái/phải. Dịch chuyển lọ dùng bảng chạm vì orientation không đo được vị trí tay trong không gian.
- Điều khiển điện thoại dùng nút giữ để cho phép rót, có hỗ trợ bàn phím. Chỉ chuyển chất khi tín hiệu mới, đã hiệu chuẩn, không đang lắc, miệng lọ ở trên lòng cốc và nghiêng về phía cốc. Thả nút/đổi tab/mất tín hiệu khóa rót; không tự hoàn tất một timeline rót sau khi đã thả. Mức chứa giảm/tăng theo phần chất thật sự được chuyển trong mô hình và giữ tổng lượng, giới hạn khi cốc đầy/lọ hết.
- Bản điện thoại sáng, có ba bước: thử góc → đưa lọ tới cốc → giữ và nghiêng. Số đo lấy từ bàn lab qua phản hồi, không tự đếm giảm bằng timer riêng. Có bảng chạm không cần cảm biến, thanh góc và vị trí dùng được bằng bàn phím. Android Chrome/iPhone Safari cần HTTPS cho cảm biến; liên kết HTTP qua LAN ghi rõ giới hạn thay cho báo đã bật thành công. Xin cả quyền orientation và motion trong cùng cử chỉ bấm trên iOS. Tham chiếu: https://developer.mozilla.org/en-US/docs/Web/API/Device_orientation_events/Detecting_device_orientation
- Gói điều khiển có session/sequence, loại gói trùng, sai thứ tự và đến quá muộn; timeout 650 ms. Tách nguồn lệnh điện thoại/máy tính, loại lệnh trùng giữa realtime/SSE, không dùng phản hồi máy tính để làm mới timestamp cảm biến. HTTP local không phụ thuộc Supabase broadcast. QR sinh tại thiết bị bằng qrcode 1.5.4, không gửi link/PIN sang dịch vụ tạo QR ngoài. Phòng HTTP/SSE là bộ nhớ tiến trình, chưa hỗ trợ điều phối phòng giữa nhiều máy chủ độc lập.
- Hướng dẫn webcam có bốn hình minh họa và trạng thái riêng cho thấy tay/nhận nắm/đã cầm/đang nghiêng. Nhận diện nắm không tự gán là đã cầm; cảnh chỉ nhận dụng cụ ở gần bàn tay. Giữ ngón út 0,7 giây mới mở tủ. Nắm đơn lẻ không tự rót. Dựng cổ tay, xòe hoặc mất tracking ngừng chuyển chất.
- Sửa tay xuyên bàn: tay webcam trong Hóa học được dựng cùng scene/camera và depth buffer của phòng, không phủ toàn màn hình bằng canvas 3D khác. Dùng chung phép chiếu tâm bàn tay cho model và thao tác cầm. Tịnh tiến cả bộ khớp để giới hạn thể tích tay trên mặt bàn, không ép riêng các ngón làm biến dạng; kiểm tra cả vành/đáy của bình nghiêng khi hạ xuống. Găng cầm bình điện thoại vẫn hiện, bỏ đoạn tay áo dài 0,76 đơn vị đâm qua bàn. Lớp trỏ 2D riêng chỉ dùng cho chọn nút.
- 45 ca kiểm tra cục bộ đã qua (33 khoa học/camera + 12 điều khiển/va chạm), TypeScript và lint các tệp sửa đã qua. Kiểm thử HTTP/SSE thật trên localhost qua tạo/ghép phòng, dấu góc, thả nút, gói cũ/sai thứ tự và tách phản hồi đã qua sau khi khởi động sạch dev server. Singleton cũ trong hot reload từng giữ phiên bản bộ lọc trước đó; không coi phiên đó là kiểm chứng bản cuối.
- Chrome native: webcam thật xin quyền một lần và chạy nhận diện khoảng 9 fps, nút tắt hoạt động; khung hình không có tay nên chưa xác nhận nhận dạng cầm/nghiêng/thả bằng tay thật. Hai cửa sổ lab/controller đã ghép được: nghiêng trái/phải khi chưa giữ nút không rót; các nhịp giữ/thả chuyển khoảng 1% sang cốc và mức chứa giữ nguyên sau khi thả. Quan sát console controller không có lỗi ứng dụng trong phiên này. Chưa thử cảm biến trên Android/iPhone thật; giả lập viewport không xác nhận phần cứng.
- Lệnh định dạng Prettier cuối không được thực thi vì bộ duyệt tự động hết hạn mức, không phải kết luận thao tác không an toàn. Không bỏ qua bộ duyệt; các sửa mã và kiểm tra cục bộ độc lập vẫn hoàn tất. Không gọi API AI/TTS, không ghi dữ liệu LMS/Supabase thật, không triển khai công khai.
- Build production sau sửa va chạm tay đã qua (còn cảnh báo dynamic dependency của MediaPipe). Server production đang chạy cổng 3000. Kiểm thử HTTP/SSE trên production qua đủ ca với 7 sự kiện, và 11 route chính đều HTTP 200. Chưa rà lại hình ảnh production sau sửa va chạm: phiên CUA bị reset, khởi tạo lại trả `failed to write kernel assets ... os error 3`. Không khẳng định đã kiểm tra trực quan bàn tay thật trên bản cuối.

## Khôi phục logo và xử lý canvas trống — 15/12/2026

- Thanh đầu trang `/lab/3d` đã thiếu `LogoMark` khi đổi sang wordmark. Khôi phục component logo gốc dùng `/logo/logo_catnen.png`, giữ chữ SimLab và đường về trang chủ; có kích thước riêng cho thanh điều hướng nhỏ.
- Ảnh phản hồi cũng cho thấy toàn bộ cảnh 3D trống. Rà mã thấy effect cleanup trong `Lab3DScene` gọi trực tiếp `renderer.dispose()`/`forceContextLoss()`, có thể phá renderer đang dùng khi React phát lại effect/hot refresh. Bỏ cleanup này, để Canvas quản lý vòng đời renderer. Chưa tái hiện trực tiếp được nguyên nhân trên trình duyệt vì CUA vẫn lỗi khởi tạo.
- Model tay chỉ gắn vào cảnh khi có tay được nhận diện, có Suspense riêng; việc tải phần tay không chặn cả phòng. Thêm trạng thái tải dựa trên frame có draw call thật, báo lỗi khi không vẽ được/mất context/vòng render dừng, có nút remount riêng canvas và giữ trạng thái dụng cụ ở component cha. Không để `fallback=null` biến thành canvas trống im lặng.
- Bổ sung bốn ca kiểm tra cho canvas chưa vẽ, loop dừng, tab chạy nền và mất WebGL context. Tổng 49 ca đã qua; TypeScript và lint các tệp thay đổi đã qua. Công cụ trình duyệt trả lỗi kernel assets, nên chưa xác nhận trực quan bản cuối và không tuyên bố nguyên nhân ảnh trống đã được tái hiện.
- Build production cuối đã qua và server được để chạy cổng 3000. Trang lab trả HTTP 200; ảnh gốc PNG và hai kích thước tối ưu 48/96 px đều trả HTTP 200, đúng kiểu ảnh và có dữ liệu. Model tay sau lần nhận diện đầu được giữ lại để ẩn/hiện nội bộ, tránh cấp phát geometry lại mỗi lần mất tracking ngắn.

## Thay hình bàn tay và kiểm thử điện thoại local — 15/12/2026

- Thay toàn bộ cổ tay/lòng bàn tay/khớp dạng cầu và các ống xương rời bằng một bề mặt da kín, liên tục, có năm ngón thuôn và các bản móng theo đốt cuối. Không đổi màu đầu ngón sang cam phát sáng khi nắm. Model do dự án tự sinh bằng trường khoảng cách, không dùng FBX tham khảo thiếu thông tin giấy phép.
- Asset `public/models/student-hand.json` có 5.028 đỉnh, 10.052 tam giác. Script sinh ở `scripts/generate-hand-surface.ts`; `HandSurfaceDeformer` dùng bốn trọng số mỗi đỉnh để bám 21 landmark. Hai tay có geometry động riêng, tái dùng dữ liệu nguồn; không tạo sphere/cylinder cho mỗi khớp. Dựng preview hình học tĩnh để kiểm tra hình bàn tay; không coi preview này là ảnh chụp giao diện thực.
- Kiểm tra bề mặt cùng một thành phần liên thông, kín, hướng tam giác ra ngoài, không có tam giác diện tích bằng không; trọng số tổng bằng một; rest pose giữ nguyên hình. Kiểm tra hai tay ở các mức co ngón, xoay và hạ xuống bàn: dữ liệu hữu hạn, không bung đỉnh. Khóa sàn dựa thêm vào điểm thấp nhất của bề mặt thật, giữ nguyên va chạm chung với bộ điều khiển.
- Hộp ghép điện thoại có ba bước cụ thể, phân biệt HTTP/Wi‑Fi với HTTPS, nhắc Safari/Chrome và giải thích vì sao không nhập localhost trên điện thoại. Sao chép link chỉ báo thành công sau khi clipboard hoàn tất; HTTP không có clipboard sẽ chọn ô và hướng dẫn chép thủ công.
- Thêm phản hồi trạng thái lab trong HTTP ACK, hỗ trợ đường thử không có SSE. Sửa so sánh timestamp phản hồi khi đồng hồ điện thoại và laptop khác nhau. Gói HTTP có giới hạn một yêu cầu cảm biến đang chờ, timeout 650 ms; gói dừng đi ngay riêng. Chế độ HTTP qua relay khóa rót cho đến khi phản hồi đủ nhanh và khóa lại khi chậm/mất phản hồi.
- Chuẩn bị gateway HTTPS thử riêng từng phòng, khóa ngẫu nhiên, cookie HttpOnly/Secure/SameSite=Lax, chặn route/app/API ngoài danh sách, chặn phòng khác/tạo phòng/ghi chéo origin; hết hạn 30 phút. Chỉ phát QR sau kiểm tra HTTPS thật và độ trễ. Metadata thử local có heartbeat, tự vô hiệu sau 10 giây nếu helper dừng. Hướng dẫn đầy đủ tại `docs/PHONE_TESTING.md`.
- Thử Cloudflare không đạt: các tên miền mới NXDOMAIN trên máy và hai DNS công khai. Thử localhost.run với ED25519 đã đối chiếu tài liệu chính thức: TLS, redirect riêng, cookie, HTML và JS thành công, nhưng khoảng 4 giây/yêu cầu và có asset timeout 30 giây. Không coi là phiên gyro đạt yêu cầu; đã dừng mọi relay, xóa QR/metadata không dùng được, kiểm tra không còn tiến trình tunnel của dự án. Không đổi DNS, tường lửa, trust store hay cấu hình/khóa SSH cá nhân.
- Bản cuối: 53 nhóm hồi quy đã qua (33 khoa học + 17 điều khiển/canvas/phiên HTTPS + 2 bề mặt tay + gateway), typecheck/build/lint và `git diff --check` qua; lint còn các cảnh báo có sẵn ở những phần khác, build còn cảnh báo dependency MediaPipe. Kiểm thử HTTP/SSE trên production qua 7 sự kiện, gồm phản hồi qua HTTP ACK, dấu trái/phải, giữ/thả, gói cũ và dữ liệu quá hạn. Route lab, remote, logo và model tay đều HTTP 200; xác nhận API không còn phát phiên HTTPS đã dừng. Production tiếp tục chạy `0.0.0.0:3000`, LAN hiện tại `192.168.1.48`.
- Công cụ CUA vẫn lỗi `failed to write kernel assets ... os error 3`. Chưa kiểm chứng trực quan tay mới trên webcam hoặc gyro Android/iPhone vật lý; không đồng nhất kiểm tra hình học/giao thức với kiểm thử thiết bị thật. Cần HTTPS ổn định để kiểm chứng gyro trên thiết bị; local HTTP dùng bảng chạm.

## Quyền ký hiệu tay, theo dõi điện thoại và thư viện thực nghiệm — 16/12/2026

- Camera tay chỉ phát lệnh giao diện: ngón út mở/đóng danh mục, ngón trỏ giữ để chọn, V cuộn. Gỡ toàn bộ nhánh GRAB/POUR/acquire/drag theo camera ở Chemistry Workbench, đồng thời xóa trạng thái cầm kiểu left/right còn sót. Chuột và điện thoại vẫn hoạt động. Ký hiệu không điều khiển mô phỏng phía sau một hộp thoại đang mở.
- Dựng lại danh mục hóa chất bằng nút/hàng dữ liệu, công thức + tên + trạng thái, bộ lọc, ô tìm hỗ trợ chữ Việt/công thức số dưới và phản hồi giữ ngón trỏ. Bỏ màn chọn bằng nắm/chụm, bố cục thẻ nhiều màu, laser/badge và cuộn bằng xòe tay không nhất quán. Giữ tìm kiếm, phân nhóm, các hóa chất cũ, nước/oxit, gợi ý theo cốc và bàn phím/focus.
- Vật lý dùng V để chạy/tạm dừng hoặc ghi số đo tĩnh, xòe để dừng, út đổi bài, trỏ vào nút để thao tác; có bước tăng/giảm thông số và các lựa chọn được gắn đích cho con trỏ. Giữ chế độ bật quyền chủ động, các bài cũ, đồ thị, sổ đo và CSV.
- Thêm theo dõi dấu ArUco 37 hiển thị trên điện thoại. Webcam máy tính đọc dấu để lấy dịch chuyển tương đối ngang/nâng và ước lượng sâu từ kích thước; góc lấy từ dấu hoặc kết hợp gyro khi đã có quyền HTTPS. Dùng chung camera với ký hiệu, không upload hình. Dấu chính xác mới nhận, mất dấu khóa rót; mẫu quá nhỏ bị từ chối. Chỉ điện thoại đã ghép với dữ liệu mới có quyền tác động bình; nút rót trên điện thoại bị khóa khi chưa thấy dấu.
- Thêm chế độ chỉ IMU: tích phân ngắn hạn gia tốc tuyến tính đã quay về hệ tham chiếu, reset vận tốc khi đứng yên, giới hạn độ trôi và cân bằng lại. Đây là ước lượng, không phải đo vị trí tuyệt đối. Không có gia tốc tuyến tính mới thì không cho rót. Bảng chạm vẫn là dự phòng; khi dùng dấu thì ẩn bảng vị trí/góc không có quyền để tránh hai bộ ghi đè nhau. Gói theo dõi đi qua HTTP/SSE với trackingMode/epoch/position.
- Bộ nhận ký hiệu giờ tải model Google float16 version 1 và WASM SDK 1.1.1 từ public/hand-tracking (48.488.701 byte cho 7 tài nguyên). Đối chiếu MD5 từ Google Storage, SHA256 model fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1; thêm manifest, NOTICE và giấy phép Apache 2.0. Nếu mô hình ký hiệu chưa tải xong, camera đọc dấu điện thoại vẫn chạy.
- Tải 59 video Commons không sửa nội dung, tổng 496.588.007 byte, có author/source/license/sha1 trong public/experiment-videos/ATTRIBUTION.json; bỏ video dược phẩm không liên quan. Kiểm tra checksum từng tệp theo Commons, sửa hai lỗi mạng bằng tải lại. Không tải lại YouTube/Vimeo khi chưa có quyền. Thư viện mở từ Hóa học/Vật lý, phát local bằng native controls, nguồn/giấy phép đi cùng; một số tên thí nghiệm phổ biến có tiếng Việt. Gắn video theo cặp/điều kiện phù hợp; giữ video đồng–axit có sẵn và ghi rõ khi khác nồng độ mô hình.
- Thêm bảng giải thích nổi phương trình, quan sát, điều kiện, liên kết chi tiết/video; trình phát đổi sang nền sáng. Cu/HCl không đổi màu giả; Cu/HNO3 loãng xét NO và khí NO mới được thêm vào kho, khác NO2 ở chế độ đặc. Cu/H2SO4 cần đặc + nóng; nhiệt nhôm cần mồi; nhiên liệu/oxi không tự cháy chỉ vì trộn. Biure cần môi trường kiềm nên chưa khẳng định màu tím chỉ từ protein + CuSO4. Cặp chưa có dữ liệu được báo chưa kiểm chứng, không suy diễn không phản ứng.
- Tách cháy khỏi nổ: âm nổ/chớp chỉ với flash được khai báo, tia lửa có điều kiện, không tự thêm khói cho mọi ngọn lửa, không có nắp bọt trắng mặc định trên mọi khí, bỏ vòng sóng phát sáng mang tính minh họa và dùng hạt lửa mềm. Mô hình vẫn định tính; không cam kết động học, nồng độ, áp suất hay mọi hỗn hợp 100% như thực nghiệm.
- Kiểm tra cuối: 59 nhóm hồi quy qua (33 khoa học, 17 thiết bị/canvas/phiên, 2 bề mặt tay, 6 tương tác/video/local model, 1 gateway); validate 98.700 tổ hợp cặp chất/điều kiện qua kiểm tra ID/effect; typecheck, lint và production build qua (còn các cảnh báo có sẵn). Bộ ArUco thật nhận marker tổng hợp ở bốn góc xoay với Hamming 0; thử thêm các kích thước nhỏ trong kiểm tra riêng. Đây chưa phải kiểm thử webcam/điện thoại vật lý.
- HTTP production: ghép phòng, dấu góc, giữ/thả, packet cũ/sai thứ tự, feedback HTTP và trường camera/epoch qua 8 sự kiện SSE. 59 video đều HEAD 200, đúng size/MIME, GET Range 206 và chữ ký WebM; 7 tài nguyên nhận tay cùng license đều phục vụ được, WASM đúng MIME/header. Hóa học, Vật lý, remote và dấu SVG trả 200. Server để chạy 0.0.0.0:3000, LAN 192.168.1.48; không bật lại tunnel chậm.
- CUA tiếp tục lỗi kernel assets os error 3 nên chưa kiểm chứng hình ảnh frontend hoặc thao tác phần cứng thực trong phiên. Đã yêu cầu người dùng thử vật lý sau khi ghép lại. Hướng dẫn và giới hạn đầy đủ ở docs/PHONE_TESTING.md. Không chạy API AI/TTS, không ghi LMS/Supabase thật và không triển khai công khai.

### 16/12/2026 — Sửa nền tối còn sót ở trang Sinh học

- Nguyên nhân: `/biology` tự thêm lớp `dark` vào HTML và wrapper; `BiologyBench` chỉ truyền chế độ sáng khi được mở từ studio. Đã bỏ việc tự bật tối, chuyển trang và trạng thái chờ sang sáng, truyền `light` cho cả ba viewer và đặt mặc định sáng trong các viewer dùng chung.
- `UnifiedNavbar` dùng nền trắng cho thanh chính, menu điện thoại và tài khoản; bỏ công tắc sáng/tối theo yêu cầu dùng giao diện sáng. Giữ logo, đăng nhập và tất cả đường dẫn bộ môn; chuyển mốc menu desktop sang XL để tránh ép các mục ở màn hình nhỏ.
- Thanh chuyển không gian Sinh học, nút camera, bảng điều khiển nội tạng/cắt lớp, thông báo cử chỉ, lỗi tải, bài tập và bài kiểm tra dùng nền sáng, chữ đậm màu. Thanh chuyển không gian có dòng riêng khi màn hình hẹp và nút báo trạng thái `aria-pressed`. Giữ nguyên màu, texture và ảnh minh họa của mô hình.
- Bỏ các ghi đè màu dựa vào chuỗi class trong `studio.css`: các thành phần Sinh học tự quản lý cùng bảng màu ở cả hai đường vào, tránh ghi đè chữ trắng của nút được chọn thành chữ tối trên nền đậm.
- Kiểm tra: 59 nhóm hồi quy, typecheck, lint (các cảnh báo có sẵn) và production build đều qua; `git diff --check` qua với cấu hình xuống dòng hiện có. HTTP 200 cho 7 trang công khai, 29 script và 4 CSS của trang Sinh học cùng logo gốc. Kiểm tra bundle phục vụ xác nhận thanh trắng, nền 3D sáng, điều hướng responsive và không có mã bật lại `dark` của trang này.
- Server production chạy `0.0.0.0:3000`. CUA vẫn lỗi khởi tạo kernel assets (os error 3), nên chưa kiểm chứng bố cục bằng trình duyệt/ảnh chụp mới trong lượt này; kiểm tra HTTP và bundle không được coi là kiểm tra render trực quan.

### 16/12/2026 — Hợp nhất giao diện các môn và khu vực học tập

- Thay UnifiedNavbar cũ bằng thành phần WorkspaceNavbar dùng chung cho trang chủ và các bộ môn; phân tách thanh điều hướng môn học với thanh điều khiển thí nghiệm, giữ toàn bộ liên kết và tài khoản. Font SimLab Sans/Be Vietnam Pro tự lưu trữ được dùng toàn ứng dụng, bỏ giãn chữ mặc định gây khó đọc tiếng Việt.
- Làm lại ba bàn Vật lý thường bằng sơ đồ SVG, bảng thông số có ô nhập số và thanh trượt, chỉ dẫn ngắn, bốn chỉ số và sổ thực hành xuất CSV. Giữ U/R/công tắc/bóng đèn; chiều dài/khối lượng/trọng trường/lực cản/vectơ/năng lượng/con lắc kéo thả; tiêu cự/khoảng cách/chiều cao/ba tia/ảnh thật-ảo. Chế độ trình chiếu thoát bằng Escape. Số liệu được giữ trong sessionStorage khi chuyển môn và có giới hạn 100 bản ghi.
- Con lắc tiếp tục dùng bộ tích phân và hàm năng lượng đã kiểm thử. Bố trí quang học tự co để vật luôn hiện trong miền thông số; ảnh quá xa được ghi rõ ngoài vùng vẽ. Tọa độ kéo tính cả khoảng trống do giữ tỷ lệ sơ đồ, không dùng tỷ lệ toàn hộp gây lệch chuột/chạm.
- Kho hóa chất 2D chuyển từ ô nhỏ sang danh sách công thức/tên/trạng thái/cảnh báo; giữ tìm không dấu, công thức chỉ số dưới, lọc nhóm, kéo bằng chuột/chạm, dọn và thay từng vị trí. Gợi ý cặp phản ứng là bộ lọc tùy chọn; không khóa chất chỉ vì thiếu dữ liệu phản ứng. Thu gọn chiều cao trống của bàn, trạng thái tải luôn sáng.
- Bài thực hành có hướng dẫn/quiz, thư viện thí nghiệm, hộp an toàn, kết quả phản ứng và trang luyện phương trình chuyển về nền trắng/sáng, giảm bóng, bo góc và nền phát sáng. Giữ logic bài tập/chấm điểm/luyện tập. Trợ giúp thường và trợ giảng Hóa học có nhãn dễ hiểu, nền trắng, kéo/di chuyển bằng bàn phím và giới hạn trong màn hình. Không gọi AI/TTS hoặc ghi dữ liệu học sinh/giáo viên khi kiểm thử.
- Trang chủ dùng cùng thanh điều hướng và thông điệp mô tả chức năng; chỉnh hướng dẫn cử chỉ đúng với mô hình camera ra lệnh/điện thoại điều khiển bình. Cập nhật font, khoảng cách và kiểu bảng/panel của không gian giáo viên/học sinh qua thành phần chung.
- 64 nhóm hồi quy qua: thêm ba kiểm tra SSR bàn Vật lý, ánh xạ con trỏ ở viewport rộng/dọc và kiểm tra bố trí/giao điểm tia của 135 tổ hợp quang học. Typecheck qua; lint không lỗi, còn cảnh báo đã có, đã xử lý cảnh báo dependency phát sinh trong ChemicalSelector. Kiểm tra SSR/hình học không thay thế kiểm tra tương tác trình duyệt.
- Cả runtime CUA lẫn node_repl/sky đều báo lỗi khởi tạo kernel assets, os error 3. Không có ảnh chụp hay kiểm chứng bố cục frontend trong trình duyệt thật ở lượt này.
- Kiểm tra cuối: sửa thêm FormattedAIMessage còn chữ sáng trong tiêu đề, công thức và danh sách; không để nội dung trả lời biến mất trên hộp trắng. Production build cuối qua. Server chạy lại 0.0.0.0:3000; HTTP 200 ở 13 URL trang, 9 CSS và 56 script/font/logo, trong đó 12 tập font nội bộ. Đã kiểm tra HTML Vật lý có SVG, ô nhập số, chỉ số và điều hướng mới. Không gọi endpoint AI/auth/ghi lớp học. Chưa kiểm thử render hay thao tác frontend bằng trình duyệt thật do lỗi runtime nêu trên.

### 16/12/2026 — Mở rộng Vật lý 2D từ 3 lên 20 bài

- Trang /physics mở danh mục 20 bài thuộc 6 nhóm: Cơ học (5), Dao động–Sóng (4), Điện học (3), Quang học (4), Nhiệt học (2), Chất lưu (2). Danh sách có tìm không dấu/công thức và lọc nhóm; tìm RC ưu tiên đúng mã bài. Giữ các URL mode=pendulum/circuit/optics, thêm 17 URL; chọn Đổi bài để về danh mục, hỗ trợ Back của trình duyệt.
- Các bài mới: con lắc lò xo, ném xiên, mặt phẳng nghiêng, va chạm, khúc xạ/phản xạ toàn phần, sóng dừng, Archimedes, rơi tự do, Newton II, Hooke, điện trở nối tiếp/song song, mạch RC, Young, khí lý tưởng, cân bằng nhiệt, áp suất chất lỏng, gương phẳng. Mỗi bàn mới có sơ đồ SVG riêng, đồ thị định lượng, bốn số đo và sổ xuất CSV; chín bài động có tạm dừng/tua thời gian/0,5×–5×, dừng tại biên phép đo và khi trang bị ẩn.
- Dùng lại bộ tính đã kiểm tra cho bảy bài trong physicsStudio; mười mô hình bổ sung được tách trong physics2d.ts. Các bước đổi µF→F, nm/mm→m, L→m³, cm²→m² được kiểm tra. Giả thiết được ghi rõ: không cản không khí, lò xo Hooke lý tưởng, nguồn lý tưởng, tia gần trục, khí đơn nguyên tử, hai bình trao đổi nhiệt qua cầu H và không thất thoát ra ngoài. Công thức và nguồn tham khảo OpenStax được gắn tại từng bài; đã đối chiếu các chương rơi tự do, Newton, dao động, RC, Young, khí và nhiệt.
- Ba bàn gốc tiếp tục hoạt động; bổ sung context để cả 20 bài có ba bước khảo sát và câu tự kiểm tra có giải thích. Đây là tự kiểm tra tại bàn, không ghi điểm lớp. Luồng giao/nộp bài có sẵn được giữ nguyên.
- Cải thiện nhập số để giá trị hiển thị khớp bước đo, lưu thêm thời gian mô phỏng sáu chữ số thập phân vào CSV của bài động. Thông số không hợp lệ bị chặn/clamp; mode sóng và công tắc được lượng tử hóa đúng. Số liệu vẫn giữ theo phiên trình duyệt. Cập nhật mô tả môn Vật lý trên trang chủ.
- Kiểm thử bổ sung 16 nhóm: danh mục/tìm kiếm, tham số biên, kết quả cả 20 mô hình, clock, 10 định luật/tình huống vật lý, SSR của 17 bàn mới có quy trình/quiz, sơ đồ/đồ thị tại các biên và phản xạ toàn phần. Cộng 64 nhóm cũ thành 80 nhóm. Typecheck và lint qua (cảnh báo có sẵn ở các phần khác). Script test-physics-2d-http.ts kiểm tra danh mục, 20 URL, ID sai/trùng và tài nguyên, chạy khi production server đang hoạt động.
- Kết quả cuối: production build và 80 nhóm hồi quy qua; typecheck qua, không có cảnh báo lint mới. `npm run test:physics:http` qua danh mục 20 dòng, 20 URL mở trực tiếp đúng bàn, ID sai/trùng trả về danh mục, 5 CSS/15 script/logo đều 200. Trang physics dùng server để chọn mode ngay ở lần tải đầu. Server để chạy 0.0.0.0:3000.
- Đã thử lại CUA bằng tab Chrome riêng; runtime vẫn lỗi kernel assets os error 3. Chưa kiểm chứng thao tác/ảnh frontend bằng trình duyệt thật trong lượt này. Kết quả HTTP, SSR, hình học và công thức không được mô tả là kiểm thử tương tác trình duyệt. Không gọi AI/TTS, không ghi dữ liệu lớp và không bật webcam/cảm biến để giả nhận đã kiểm thử phần cứng.
