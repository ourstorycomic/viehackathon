import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export default function PracticeFooter({
  children,
}: {
  children?: React.ReactNode;
}) {
  return (
    <footer className="practice-footer" aria-label="Thông tin Simlab Education">
      <div className="practice-footer-main">
        <div className="practice-footer-intro">
          <Link href="/" className="practice-footer-brand">
            <Image src="/logo/logo_catnen.png" alt="" width={36} height={36} />
            <span>
              simlab<span className="practice-footer-dot">.</span>
              <small>EDUCATION</small>
            </span>
          </Link>
          <p>
            Không gian thực hành khoa học cho nhà trường.
            <br />
            Khám phá bằng mô hình, kiểm chứng bằng thực nghiệm.
          </p>
        </div>
        <nav aria-label="Phòng thực hành">
          <h2>Phòng thực hành</h2>
          <Link href="/lab">
            Hóa học <ArrowUpRight size={13} />
          </Link>
          <Link href="/physics">
            Vật lý <ArrowUpRight size={13} />
          </Link>
          <Link href="/biology">
            Sinh học <ArrowUpRight size={13} />
          </Link>
          <Link href="/lab/3d">
            Không gian 3D <ArrowUpRight size={13} />
          </Link>
        </nav>
        <nav aria-label="Dạy và học">
          <h2>Dạy và học</h2>
          <Link href="/dashboard/teacher">
            Dành cho giáo viên <ArrowUpRight size={13} />
          </Link>
          <Link href="/dashboard/student">
            Dành cho học sinh <ArrowUpRight size={13} />
          </Link>
          <Link href="/minigame">
            Luyện tập kiến thức <ArrowUpRight size={13} />
          </Link>
          {children && (
            <div className="practice-footer-resources">{children}</div>
          )}
        </nav>
      </div>
      <div className="practice-footer-bottom">
        <small>© {new Date().getFullYear()} Simlab Education.</small>
        <span>
          Quan sát<span aria-hidden="true">/</span>Thực hành
          <span aria-hidden="true">/</span>Thấu hiểu
        </span>
        <Link href="/">
          Trở về trang chủ <ArrowUpRight size={12} />
        </Link>
      </div>
    </footer>
  );
}
