# Cuộn danh sách và thao tác 3D trên máy tính

## Lỗi tủ hóa chất

Kho Hóa học 2D và tủ 3D trước đây dùng chung tên `.chemical-register`. Quy tắc toàn cục `height: 100%` và bố cục flex của kho 2D đã tác động vào danh sách con trong popup 3D. Khung bên ngoài có `overflow: auto`, nhưng nội dung bị cắt trong khung con nên không tạo được chiều cao cuộn đúng.

Tủ 3D hiện dùng bộ tên riêng `.cabinet-register-*`. Danh sách có chiều cao nội dung tự nhiên, vùng cuộn riêng, thanh cuộn, cuộn cảm ứng, nút Lên/Xuống và điều hướng bàn phím. Trên cửa sổ thấp, toàn hộp thoại có thể cuộn để các mục và nút cuối vẫn tiếp cận được.

- Cuộn chuột trong danh sách để xem đủ 128 hóa chất.
- Từ ô tìm kiếm, nhấn **↓** để chuyển tới kết quả đầu tiên.
- Trong danh sách: **↑/↓** di chuyển giữa các chất, **PageUp/PageDown** chuyển trang, **Home/End** tới đầu/cuối; **Enter** hoặc **Space** chọn bằng nút tiêu chuẩn.
- **Tab/Shift+Tab** đổi vị trí focus; **Escape** đóng tủ.
- Phím điều khiển cảnh 3D không chạy khi đang mở popup hoặc gõ vào ô nhập.

## Hóa học 3D bằng chuột và bàn phím

Không cần bật camera để chọn chất, di chuyển hoặc rót. Thanh điều khiển dụng cụ nằm ngay dưới vùng 3D và có trạng thái dụng cụ đang chọn.

| Thao tác | Chuột / nút | Bàn phím khi vùng 3D có focus |
|---|---|---|
| Chọn dụng cụ | Nhấp bình hoặc các nút Lọ/Cốc | 1 / 2 |
| Di chuyển trên bàn | Kéo bình | Mũi tên |
| Nâng/hạ | Shift + kéo, hoặc nút Nhấc/Hạ | PageUp / PageDown |
| Nghiêng trái/phải | Alt + kéo, hoặc nút nghiêng | Q / E |
| Giữ thẳng | Nút Giữ thẳng | R |
| Đặt xuống mặt bàn | Nút Đặt xuống bàn | 0 |
| Rót vào cốc | Nút Rót | P |
| Mở tủ | Nút Chọn hóa chất | C |
| Xoay góc nhìn | Kéo nền 3D | W / A / S / D |
| Thu phóng | Cuộn chuột | + / − |
| Về bàn thực hành | Nút đặt lại góc nhìn | Home / H |

Nhấp vùng 3D để đưa focus vào đó trước khi dùng phím. Giữ Shift khi điều chỉnh vị trí hoặc góc bằng phím để đi bước nhỏ. Di chuyển/nghiêng riêng không tự phát lệnh rót; nút Rót/phím P là thao tác chủ động.

Vị trí và góc được giới hạn theo bàn; đáy/cạnh của dụng cụ nghiêng được giữ trên mặt bàn. Dụng cụ ở cùng độ cao không được di chuyển chồng vào nhau, nhưng có thể nhấc cao rồi đưa lên phía trên cốc. Khi kéo bình, điều khiển xoay góc nhìn được tạm khóa; khi mất pointer capture hoặc cửa sổ mất focus thì kết thúc kéo.

Điện thoại vẫn được hỗ trợ. Mở ghép điện thoại để chuyển sang chế độ điện thoại. Thao tác chuột/phím hoặc nút Chuột & bàn phím lấy lại quyền điều khiển trên máy tính; các gói cảm biến không đồng thời giành vị trí bình với thao tác này. Ký hiệu tay vẫn dùng phát lệnh theo thiết kế trước đó.

## Vật lý 3D

Các bài vẫn có nút, thanh trượt và điều khiển chuột. Sau khi nhấp vùng mô hình: WASD và +/− đổi góc nhìn; Space chạy/dừng bài động, R đặt lại, M ghi số liệu, Home căn lại góc nhìn. Những phím này không can thiệp trường nhập hoặc hộp thoại.

## Kiểm chứng và giới hạn

- `npm run test:desktop`: kiểm tra phím tắt và các ngữ cảnh phải bỏ qua, giữ phím liên tục, bước nhỏ, giới hạn bàn, cạnh bình nghiêng, khoảng cách tới cốc, điều hướng đủ danh sách và render 128 nút chọn chất.
- Kiểm tra CSS bảo đảm tủ 3D không còn dùng lớp bố cục toàn cục của kho 2D, đồng thời có vùng cuộn riêng.
- Đã chạy lại bộ `npm test`, kiểm tra TypeScript, lint và build production. Lỗi tương thích cờ regex trong script kiểm thử đã được sửa trước bản build cuối.
- Công cụ trình duyệt hiện mất kết nối (`Transport closed`), nên chưa xác nhận cuộn chuột, pointer capture và hình ảnh WebGL bằng thao tác trình duyệt thật trong lượt này. Kiểm thử mã không được coi là thay thế cho kiểm tra tương tác đó.
