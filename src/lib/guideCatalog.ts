import type { TourStep } from "@/components/Tour";
import { PHYSICS_2D_LESSONS } from "./physics2dCatalog";

export interface WorkspaceGuideDefinition {
  id: string;
  steps: TourStep[];
  readyTarget?: string;
  auto?: boolean;
}
type Step = [
  target: string,
  title: string,
  description: string,
  illustration?: TourStep["illustration"],
];
const define = (
  id: string,
  entries: Step[],
  readyTarget?: string,
): WorkspaceGuideDefinition => ({
  id,
  readyTarget,
  steps: entries.map(([target, title, description, illustration]) => ({
    target,
    title,
    description,
    illustration,
  })),
});

export const guides = {
  home: define("home", [
    [
      "#phong-thuc-hanh",
      "Chọn phòng thực hành",
      "Chọn Hóa học, Vật lý hoặc Sinh học để mở mô hình và bài thực hành của môn đó.",
    ],
    [
      "#cach-dieu-khien",
      "Chọn cách điều khiển",
      "Xem minh họa cho chuột, ký hiệu tay và điện thoại. Có thể bắt đầu bằng chuột ngay, không cần bật camera.",
      "observe",
    ],
    [
      "#lop-hoc",
      "Dạy và học theo lớp",
      "Giáo viên tạo lớp và giao bài; học sinh tham gia bằng mã lớp để nhận bài và theo dõi kết quả.",
      "record",
    ],
  ]),
  chemistry: define(
    "chemistry",
    [
      [
        "#tour-chemical-selector",
        "Chọn hóa chất",
        "Dùng nhóm hóa chất và ô tìm kiếm. Chọn chất thứ nhất, rồi chất thứ hai; có thể chọn vị trí cần thay ngay trong kho.",
      ],
      [
        "#tour-beaker-area",
        "Quan sát thí nghiệm",
        "Các chất đã chọn xuất hiện trên bàn. Khi đủ hai chất, quan sát màu, khí hoặc kết tủa. Chọn thí nghiệm mẫu nếu muốn thực hành theo bài.",
        "observe",
      ],
      [
        ".app-contextbar",
        "Thử lại và ghi nhận",
        "Dùng thanh công cụ để mở bài mẫu, đốt nóng khi bài yêu cầu hoặc xóa bàn. Kết quả phản ứng có phương trình, hiện tượng và video khi có dữ liệu.",
        "record",
      ],
    ],
    "#tour-beaker-area",
  ),
  physics: define("physics-catalog", [
    [
      ".physics-catalog-search",
      "Tìm bài thực hành",
      "Tìm theo tên bài, hiện tượng hoặc công thức, chẳng hạn RC, rơi tự do hay giao thoa.",
    ],
    [
      ".physics-catalog-groups",
      "Chọn nhóm nội dung",
      "Lọc Cơ học, Điện học, Quang học và các nhóm còn lại. Chọn một bài có hình minh họa để mở bàn thực hành.",
      "observe",
    ],
  ]),
  "biology-cell": define(
    "biology-cell",
    [
      [
        "#tour-bio-tabs",
        "Ba không gian Sinh học",
        "Chuyển giữa tế bào, giải phẫu toàn thân và cơ quan. Mỗi không gian có danh mục và chú giải riêng.",
      ],
      [
        "#cell-specimen-navigation",
        "Chọn mẫu quan sát",
        "Chọn một trong các mẫu ở danh mục. Trên màn hình nhỏ, vuốt ngang danh mục để xem các mẫu còn lại.",
      ],
      [
        ".cell-specimen-workspace",
        "Chọn và tìm hiểu bào quan",
        "Kéo mô hình để xoay, cuộn hoặc chụm ngón để thu phóng. Chọn điểm ghim hoặc tên bào quan để làm sáng và đọc giải thích; dùng Chi tiết cấu trúc trên điện thoại.",
        "observe",
      ],
    ],
    ".cell-specimen-workspace canvas",
  ),
  "biology-human": define(
    "biology-human",
    [
      [
        ".atlas-workspace-toolbar",
        "Danh mục và thông tin",
        "Hai bảng mở sẵn trên máy tính. Trên điện thoại, dùng Danh mục cơ thể hoặc Thông tin cấu trúc để mở bảng; bấm lại hoặc chọn Đóng để trở về mô hình.",
      ],
      [
        ".atlas-viewport",
        "Khảo sát cấu trúc cơ thể",
        "Nhấp vào một phần cơ thể để làm sáng và xem tên. Trong danh mục, bật hoặc ẩn từng hệ; Xem riêng giúp tập trung vào một hệ.",
        "observe",
      ],
      [
        ".atlas-navigation-dock",
        "Góc nhìn và phân tách",
        "Chọn mặt trước, sau, bên hoặc phối cảnh. Kéo Phân tách cấu trúc để xem các phần tách xa nhau; dùng Thu về để khôi phục.",
        "record",
      ],
    ],
    ".atlas-canvas canvas",
  ),
  "biology-organs": define(
    "biology-organs",
    [
      [
        ".organ-catalog",
        "Chọn cơ quan theo nhóm",
        "Chọn cơ quan trong nhóm tuần hoàn, tiêu hóa, tiết niệu hoặc thần kinh và giác quan. Trên điện thoại, vuốt ngang để xem đủ danh mục.",
      ],
      [
        ".organ-model-area",
        "Khám phá trên mô hình",
        "Kéo để xoay, cuộn hoặc chụm hai ngón để thu phóng. Nhấp điểm đánh dấu để làm sáng cấu trúc và hiện phần giải thích.",
        "observe",
      ],
      [
        ".organ-study-workspace",
        "Tra cứu và điều chỉnh",
        "Danh sách cấu trúc và thông tin cơ quan nằm bên phải, hoặc phía dưới mô hình trên điện thoại. Thanh dưới mô hình có nút căn giữa, tự xoay, cắt lớp và khung dây.",
        "record",
      ],
    ],
    ".organ-model-area canvas",
  ),
  studio: define("studio-catalog", [
    [
      ".studio-subject-switch",
      "Chọn môn thực hành",
      "Chọn Hóa học, Vật lý hoặc Sinh học. Danh sách bên dưới sẽ đổi theo môn.",
    ],
    [
      ".studio-category-filter",
      "Lọc bài thí nghiệm",
      "Dùng nhóm bài và ô tìm kiếm để thu hẹp danh sách. Mỗi thẻ có hình minh họa và mục tiêu của bài.",
    ],
    [
      ".studio-catalog-grid",
      "Mở bàn thực hành",
      "Chọn một thẻ để vào không gian 3D. Khi muốn đổi bài, chọn Đổi thí nghiệm trên thanh đầu trang.",
      "observe",
    ],
  ]),
  "studio-chemistry": define(
    "studio-chemistry",
    [
      [
        ".studio-active-workspace",
        "Bàn thí nghiệm Hóa học",
        "Chọn hóa chất, rót vào cốc rồi thêm chất tiếp theo để khảo sát phản ứng. Dùng các góc nhìn của phòng để quan sát; các nút trên bàn giúp thử lại.",
        "observe",
      ],
      [
        ".studio-header-actions",
        "Chuột, ký hiệu tay và điện thoại",
        "Kéo bình để di chuyển; Shift + kéo nhấc/hạ, Alt + kéo nghiêng. Có các nút và phím điều khiển ngay dưới vùng 3D. Ký hiệu tay dùng phát lệnh; điện thoại có thể ghép nối thêm.",
        "phone",
      ],
      [
        ".studio-active-workspace",
        "Đọc kết quả thực hành",
        "Mở Dụng cụ & hướng dẫn để xem cách làm, hóa chất và kết quả. Chọn cấu trúc hoặc dụng cụ trên bàn để tìm hiểu thêm.",
        "record",
      ],
    ],
    ".studio-active-workspace canvas",
  ),
  "studio-physics": define(
    "studio-physics",
    [
      [
        ".studio-active-workspace",
        "Thiết lập thí nghiệm Vật lý",
        "Thay thông số của bài rồi chạy mô hình. Quan sát các số đo và đồ thị khi thay điều kiện thực nghiệm.",
        "observe",
      ],
      [
        ".studio-header-actions",
        "Điều khiển thuận tiện",
        "Bắt đầu bằng chuột. Điều khiển tay có bảng minh họa ký hiệu; Điện thoại có hướng dẫn ghép nối và hiệu chỉnh riêng.",
        "phone",
      ],
      [
        ".studio-active-workspace",
        "So sánh các lần đo",
        "Ghi nhận kết quả, đổi một thông số mỗi lần để so sánh. Dùng nút đặt lại trong bài khi cần bắt đầu từ điều kiện ban đầu.",
        "record",
      ],
    ],
    ".studio-active-workspace canvas",
  ),
  login: define(
    "login",
    [
      [
        ".auth-form-section .detail-tabs",
        "Đăng nhập hoặc tạo tài khoản",
        "Chọn Đăng nhập nếu đã có tài khoản, hoặc Tạo tài khoản để bắt đầu.",
      ],
      [
        ".auth-form-section form",
        "Nhập thông tin của bạn",
        "Chọn vai trò phù hợp khi đăng ký. Giáo viên quản lý lớp và giao bài; học sinh nhận bài và thực hành. Ghi nhớ đăng nhập giúp giữ phiên trên trình duyệt này.",
        "record",
      ],
    ],
    ".auth-form-section form",
  ),
  assignmentPractice: define("assignment-practice", [
    [
      ".science-lesson",
      "Đọc yêu cầu bài thực hành",
      "Xem nhiệm vụ và thông số cần đạt trước khi thao tác. Làm theo từng bước khảo sát của bài.",
    ],
    [
      ".science-lesson",
      "Thực hành và trả lời",
      "Điều chỉnh mô hình, quan sát kết quả rồi trả lời các câu hỏi của giáo viên. Kiểm tra lại trước khi chọn Nộp bài.",
      "record",
    ],
  ]),
  remoteConnect: define("remote-connect", [
    [
      ".remote-connect",
      "Ghép điện thoại với máy tính",
      "Trên máy tính, mở Điện thoại trong lab rồi quét QR hoặc nhập mã PIN tại đây. Giữ cửa sổ lab trên máy tính đang mở.",
      "phone",
    ],
    [
      "#room-pin",
      "Nhập đúng mã phòng",
      "Dùng mã đang hiển thị trên máy tính. Khi kết nối qua mạng nội bộ, cả hai thiết bị cần cùng Wi‑Fi. Cảm biến chuyển động cần kết nối HTTPS.",
    ],
  ]),
  remoteSetup: define("remote-setup", [
    [
      ".remote-setup",
      "Chọn cách điều khiển",
      "Chọn cảm biến nghiêng hoặc bảng chạm. Quyền cảm biến chỉ được hỏi khi bạn tự bấm bật; bảng chạm vẫn dùng được khi cảm biến không khả dụng.",
      "phone",
    ],
    [
      ".remote-connection",
      "Kiểm tra kết nối",
      "Chờ trạng thái máy tính đang nhận điều khiển trước khi thực hành. Khi đường truyền mất hoặc chậm, hệ thống khóa rót.",
      "observe",
    ],
  ]),
  remoteControl: define("remote-control", [
    [
      ".remote-pose",
      "Hiệu chỉnh hướng cầm",
      "Giữ điện thoại ở tư thế trung tính rồi hiệu chỉnh. Thử nghiêng trái và phải để kiểm tra lọ đi đúng hướng trước khi rót.",
      "phone",
    ],
    [
      ".remote-position",
      "Nâng và di chuyển lọ",
      "Dùng bảng chạm để nâng hạ, di chuyển. Muốn theo dõi vị trí thật, bật theo dõi dấu nhận diện và hướng màn hình điện thoại về webcam máy tính.",
      "observe",
    ],
    [
      ".remote-pour",
      "Cho phép rót có chủ đích",
      "Giữ nút cho phép rồi nghiêng theo hướng rót. Thả nút để dừng; nghiêng hoặc lắc điện thoại riêng sẽ không tự làm đổ lọ.",
      "record",
    ],
  ]),
  gameLobby: define("practice-lobby", [
    [
      ".practice-workspace main",
      "Chọn nội dung luyện tập",
      "Chọn khối kiến thức và chế độ chơi. Xem quy tắc, rồi chọn Bắt đầu khi đã sẵn sàng.",
    ],
    [
      "#btn-leaderboard",
      "Theo dõi tiến bộ",
      "Bảng xếp hạng giúp đối chiếu thành tích. Đăng nhập để lưu điểm và tiến độ theo tài khoản.",
      "record",
    ],
  ]),
  gamePlay: {
    ...define("practice-playing", [
      [
        ".practice-workspace main",
        "Nối hai vế phương trình",
        "Chọn hoặc kéo từ một chất ở cột A tới phần sản phẩm phù hợp ở cột B. Ghép đúng sẽ hiện phương trình và giải thích.",
        "observe",
      ],
      [
        ".app-contextbar",
        "Điểm và thời gian",
        "Theo dõi điểm, chuỗi đúng và thời gian hoặc số lượt của chế độ đang chơi. Đóng hướng dẫn để tiếp tục ván.",
        "record",
      ],
    ]),
    auto: false,
  },
};

export const physicsPracticeGuides = Object.fromEntries(
  PHYSICS_2D_LESSONS.map((lesson) => [
    lesson.id,
    define(
      `physics-${lesson.id}`,
      [
        [
          ".experiment-parameters",
          lesson.title,
          "Nhập giá trị hoặc kéo thanh trượt để đặt điều kiện khảo sát. Đổi một thông số mỗi lần để nhận ra tác động của nó.",
        ],
        [
          ".experiment-stage",
          "Quan sát và chạy mô hình",
          "Với bài chuyển động, dùng nút Chạy hoặc Tạm dừng. Với bài tĩnh, thay thông số để xem hình và số đo cập nhật. Hình hướng dẫn trong bài chỉ rõ từng bước.",
          "observe",
        ],
        [
          ".experiment-readings",
          "Đo, so sánh và lưu kết quả",
          "Đọc các đại lượng và phương trình; ghi từng lần đo vào sổ thực hành rồi so sánh. Có thể xuất CSV từ sổ khi cần nộp hoặc phân tích.",
          "record",
        ],
      ],
      ".experiment-stage",
    ),
  ]),
);

const dashboardDescriptions: Record<string, [string, string]> = {
  "teacher-overview": [
    "Không gian giáo viên",
    "Từ đây bạn theo dõi lớp, số học sinh, bài đã giao và kết quả. Chọn mục bên trái để mở từng phần.",
  ],
  "teacher-classes": [
    "Quản lý lớp học",
    "Chọn Tạo lớp học, nhập tên, môn và khối. Gửi mã tham gia của lớp cho học sinh; mở một lớp để xem danh sách và giao bài.",
  ],
  "teacher-assignments": [
    "Giao bài thực hành",
    "Chọn Giao bài, chọn lớp và thí nghiệm, đặt yêu cầu và hạn nộp. Danh sách giúp theo dõi các bài đã giao.",
  ],
  "teacher-results": [
    "Đọc kết quả và báo cáo",
    "Chọn lớp hoặc bài để xem lượt nộp và điểm. Mở bài làm để đọc câu trả lời, quá trình thực hành và phản hồi.",
  ],
  "student-overview": [
    "Không gian học sinh",
    "Ưu tiên các bài gần hạn ở phần tổng quan. Tham gia lớp bằng mã giáo viên gửi để nhận bài và theo dõi tiến độ.",
  ],
  "student-classes": [
    "Tham gia lớp học",
    "Chọn Tham gia lớp và nhập đúng mã. Mỗi lớp hiển thị môn, giáo viên và các bài thực hành liên quan.",
  ],
  "student-assignments": [
    "Mở và hoàn thành bài",
    "Chọn bài được giao, đọc yêu cầu rồi mở phòng thực hành. Thực hiện thí nghiệm, trả lời câu hỏi và dùng Nộp bài khi đã hoàn thành.",
  ],
  "student-results": [
    "Xem điểm và phản hồi",
    "Chọn bài đã nộp để xem điểm, câu trả lời và phản hồi. Đối chiếu những phần cần cải thiện trước lần thực hành tiếp theo.",
  ],
  "student-activity": [
    "Nhật ký học tập",
    "Xem những lần thực hành và hoạt động đã được ghi nhận theo thời gian để theo dõi tiến bộ.",
  ],
};
export const dashboardGuides = Object.fromEntries(
  Object.entries(dashboardDescriptions).map(([id, [title, description]]) => [
    id,
    define(id, [
      [".workspace-pageheading", title, description],
      [
        ".workspace-sidebar",
        "Chuyển giữa các phần",
        "Dùng danh mục để mở lớp, bài tập và kết quả. Trên màn hình nhỏ, danh mục có thể cuộn ngang hoặc thu gọn.",
      ],
      [
        ".workspace-main",
        "Thao tác trong phần đang chọn",
        "Đọc thông tin và các nút hành động của từng mục. Có thể mở lại hướng dẫn này bằng nút Hướng dẫn ở đầu trang.",
        "record",
      ],
    ]),
  ]),
);
