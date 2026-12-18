# Điều khiển phòng lab và tư liệu thực nghiệm

Camera tay chỉ có quyền phát lệnh giao diện. Trong Hóa học: ngón út mở/đóng tủ, ngón trỏ giữ một giây để chọn mục, hai ngón trỏ/giữa để cuộn. Không còn đường camera nắm/kéo/rót bình. Mỗi ký hiệu lệnh cần giữ khoảng 0,7 giây; phải hạ hoặc đổi ký hiệu trước lượt tiếp theo. Nắm/chụm tay không chọn chất trong danh mục mới.

Trong Vật lý, bật ký hiệu ở bảng Thiết lập: V chạy/tạm dừng hoặc ghi số đo ở bài tĩnh; xòe tay tạm dừng; ngón út đổi thí nghiệm. Các thông số số học có nút tăng/giảm để trỏ chọn. Chuột, bàn phím, ghi số đo, xuất CSV và các mô hình hiện có vẫn được giữ.

## Điện thoại đi theo vị trí thật

1. Trên máy tính mở lab qua `http://127.0.0.1:3000`, chọn Điện thoại → Ghép điện thoại.
2. Cho điện thoại vào cùng Wi-Fi, quét QR và mở bằng Chrome hoặc Safari. Không mở địa chỉ LAN bằng 4G hay trình duyệt trong Zalo.
3. Trên điện thoại chọn **Theo dõi điện thoại bằng webcam**. Trên máy tính nhấn **Bật webcam theo dõi điện thoại**.
4. Hướng màn hình điện thoại có dấu đen trắng về webcam. Giữ yên ở vị trí thoải mái rồi nhấn **Đặt lại vị trí chuẩn**.
5. Di chuyển/nâng điện thoại để đưa bình tới cốc. Giữ nút cho phép rót trên điện thoại rồi nghiêng. Nút rót bị khóa khi webcam chưa thấy dấu. Thả nút, mất dấu hoặc mất tín hiệu sẽ dừng rót.

Dấu ArUco được đọc trên máy tính bằng `js-aruco2`, không gửi hình camera tới server. Camera dùng chung với phần nhận ký hiệu tay; việc tải mô hình ký hiệu chậm không chặn theo dõi dấu. Chế độ này không yêu cầu cảm biến trên điện thoại, nên dùng được khi điện thoại mở HTTP trong Wi-Fi. Điểm chuẩn dùng vị trí lần đầu thấy dấu hoặc sau khi nhấn đặt lại; chiều sâu suy ra xấp xỉ từ kích thước dấu. Không phải phép đo tọa độ tuyệt đối hoặc hệ đo lường đã hiệu chuẩn.

## Cảm biến và bảng chạm

Chọn **Dùng cảm biến điện thoại** trên trang HTTPS được thiết bị tin cậy. Quyền chuyển động được hỏi khi nhấn nút. IMU đọc góc và ước lượng chuyển động tương đối trong một lượt ngắn, có đặt lại vận tốc khi đứng yên và giới hạn độ trôi. Cần có gia tốc tuyến tính mới cho phép rót ở chế độ này. Chế độ chỉ IMU không thể cam kết vị trí chính xác như hệ theo dõi quang học. Có thể bật thêm cảm biến góc trong chế độ webcam; camera lấy vị trí, cảm biến lấy góc.

**Dùng bảng chạm** là lựa chọn dự phòng. Các thanh vị trí/góc chỉ có tác dụng trong chế độ này; được ẩn khi webcam là nguồn vị trí để tránh hai bộ điều khiển ghi đè nhau. Mọi chế độ đều cần giữ nút để cho phép rót, góc đúng phía cốc, miệng bình trên cốc và dữ liệu mới.

## Phản ứng và video

Thanh công cụ có các điều kiện nhiệt độ phòng, đun nóng, axit đặc, axit đặc + đun nóng và có mồi phản ứng. Thiết lập điều kiện trước lượt thử. Không tự tạo lửa/nổ khi chỉ trộn hỗn hợp cần mồi hoặc đun nóng. Cu với HNO3 loãng xét NO ban đầu không màu; chế độ đặc xét NO2. Cu với HCl không có hiệu ứng đổi màu giả. Không tìm thấy dữ liệu khác với kết luận không phản ứng.

Mô hình vẫn định tính, chưa phải mô phỏng động học/hoạt độ/nồng độ/áp suất cho mọi hỗn hợp hoặc tái hiện thực tế 100%. Biure cần môi trường kiềm; hai chất protein + CuSO4 riêng lẻ không tự chuyển tím. Bảng nổi trình bày phương trình, mô tả, điều kiện và video nếu có cặp phù hợp. Video giữ điều kiện riêng, không khẳng định cùng tốc độ hoặc lượng chất với mô hình.

Đã tải 59 video giáo dục từ danh mục Wikimedia Commons, tổng 496.588.007 byte; loại một video dược phẩm không liên quan. Tất cả video có CC BY/CC BY-SA/CC0, giữ nguyên nội dung gốc, có tác giả, trang nguồn, URL giấy phép, kích thước và SHA1 tại `public/experiment-videos/ATTRIBUTION.json`. Danh mục ứng dụng ở `src/data/experiment-videos.json`. Không tải lại video YouTube thiếu quyền. Giấy phép thư viện nhận dấu ở `public/licenses/js-aruco2-MIT.txt`.

Thư viện **Video thực nghiệm** có trong Hóa học và Vật lý. Chỉ khi chọn xem thì trình duyệt mới tải video; bộ 497 MB không được nạp cùng trang. Các video phù hợp đã được gắn theo cặp chất, không gắn tùy tiện cho mọi phản ứng cùng màu. Server hỗ trợ byte-range để tua. Safari/Chrome cũ không hỗ trợ codec của video có thể dùng đường dẫn trang nguồn trong trình phát.

Nguồn đối chiếu: [Danh mục video Commons](https://commons.wikimedia.org/wiki/Category:Videos_of_chemistry_experiments), [ACS: đồng và axit nitric đặc](https://www.acs.org/education/activities/react-with-copper.html), [UCSB: phân biệt axit nitric loãng/đặc](https://scienceline.ucsb.edu/getkey.php?key=1914), [RSC: phản ứng thế](https://edu.rsc.org/cpd/displacement-reactions/4011106.article), [RSC: nhiệt nhôm cần kích hoạt](https://edu.rsc.org/experiments/the-thermite-reaction-between-aluminium-and-ironiii-oxide/724.article), [Wisconsin: kết tủa Cu(OH)2](https://www2.chem.wisc.edu/deptfiles/genchem/lab/ccaold/main/cuso/page1.htm), [MDN: gia tốc thiết bị](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/acceleration).

## Kiểm tra và giới hạn phiên này

`npm test`, `npm run validate`, `npm run typecheck`, lint và build đã qua. Ma trận 98.700 trường hợp là kiểm tra cấu trúc, ID sản phẩm và hiệu ứng ở năm chế độ, không phải 98.700 phản ứng được thực nghiệm xác nhận. Bộ thử đọc dấu thật nhận ảnh marker tổng hợp ở bốn góc xoay; kiểm tra dịch chuyển/nâng/nghiêng, mất dấu, hiệu chuẩn IMU, ký hiệu và điều kiện hóa học. Kiểm thử HTTP/SSE production qua cả gói theo dõi camera. 59 video trả đúng kiểu, độ dài, chữ ký WebM và HTTP 206 khi tua.

CUA vẫn lỗi khởi tạo `failed to write kernel assets ... os error 3`; chưa kiểm chứng trực quan bằng browser tự động, webcam hoặc Android/iPhone vật lý trong phiên này. Không đánh đồng ảnh marker tổng hợp và kiểm thử giao thức với kiểm thử điện thoại thật.

Các helper HTTPS tạm vẫn có ở `scripts/start-phone-https.mjs` và `scripts/phone-test-gateway.mjs`, chỉ mở đúng một phòng, có khóa và hạn 30 phút. Cloudflare thử trước bị DNS lỗi; localhost.run quá chậm. Đã dừng relay và không phát QR không đạt yêu cầu. Chỉ khởi chạy lại khi chủ động muốn thử, với quyền phù hợp; không đổi chứng chỉ hệ thống hay tường lửa để dùng chế độ webcam local.

Bộ nhận ký hiệu tay đã được lưu local tại `public/hand-tracking`: model Google float16 v1, WASM khớp SDK 1.1.1, manifest SHA256 và Apache 2.0/NOTICE. Không còn tải runtime/model từ CDN trong lúc dùng lab. Checksum MD5 được đối chiếu với Google Storage khi tải; SHA256 model là `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`. Hình camera vẫn chỉ được xử lý trên máy tính. Điều này không tự xác nhận độ chính xác trên mọi webcam, khoảng cách hay điều kiện sáng.
