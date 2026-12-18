# SimLab · Phòng lab hóa học 2D

Mã nguồn được nhập từ `simlab-main.zip`, triển khai phần việc trong bảng phân công trên nhánh `feat/view`.

## Chạy dự án

Dùng Node.js 22 LTS trở lên và npm:

```sh
npm ci
npm run dev
```

Mở [phòng lab 2D](http://localhost:3000/lab). Ví dụ: `/lab?experiment=exp-cu-hno3`, sau đó chọn nhiệt độ phòng hoặc axit đặc để so sánh NO và NO₂.

Để bật phân tích bằng AI, thêm `GROQ_API_KEY` vào `.env.local` rồi khởi động lại server. Khi chưa cấu hình hoặc dịch vụ không phản hồi, trợ lý dùng hướng dẫn tiếng Anh từ dữ liệu mô phỏng và hiển thị rõ trạng thái này. Phần lab 2D không yêu cầu Supabase; các tính năng tài khoản của dự án gốc cần cấu hình Supabase riêng.

## Phần việc đã hoàn thiện

| Mục | File chính | Kết quả |
| --- | --- | --- |
| Ba dụng cụ | `src/lib/glassware.ts`, `src/components/Beaker.tsx` | Ống nghiệm, cốc có mỏ và bình tam giác; chất lỏng được cắt theo lòng dụng cụ; chất rắn, bột và công thức hiển thị ổn định. |
| Hiệu ứng | `ReactionEffects.tsx`, `ReactionVesselEffects.tsx` | Đọc `reactionPresentation`; dùng thời điểm bắt đầu chung; hiệu ứng có trễ và kết thúc; không lặp nhãn khí. |
| Năm điều kiện | `ReactionConditions.tsx`, `src/lib/reactionModes.ts` | Trả về mode, dùng chung ánh xạ điều kiện; `LabBench` gọi engine phản ứng. |
| Phương trình | `ReactionInfo.tsx`, `src/lib/equationMarkup.ts` | Render `equationHtml`, hiện tượng và nhiệt; chỉ cho phép markup định dạng; CSS mới riêng cho bảng kết quả. |
| Video Commons | `ExperimentMedia.tsx`, `RealReactionVideoModal.tsx`, `VideoAttribution.tsx` | Dùng lại 84 clip trong ZIP, hiện tác giả/giấy phép/link nguồn/trạng thái chỉnh sửa; giữ nhãn video khác điều kiện và video tham khảo. |
| Trợ lý tiếng Anh | `LabAITutorWidget.tsx`, `FormattedAIMessage.tsx`, `src/app/api/analyze/route.ts` | Phân tích theo hóa chất và điều kiện đang chọn; server tính lại từ ID; phương trình lấy riêng từ engine, không lấy từ câu trả lời AI. |

Các component trong bảng nằm ở `src/components/` nếu không ghi đường dẫn đầy đủ. Không thay đổi bộ máy phản ứng `src/lib/reactions.ts` và các file CSS giao diện chung có sẵn trong ZIP.

## Kiểm tra

```sh
npm run typecheck
npm run lint
npm test
npm run test:view
npm run build
```

`test:view` kiểm tra năm mode, markup phương trình, attribution của 84 clip, dữ liệu đầu vào API, phương trình không bị dữ liệu client/AI ghi đè và phản hồi tiếng Anh khi không có kết nối AI. Bộ `test:reactions` kiểm tra 182 cặp chất ở năm điều kiện và tính toàn vẹn của các video trong ZIP.
