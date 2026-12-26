import Image from "next/image";
import Link from "next/link";
import logoIcon from "@/app/icon.png";
import dog from "@/assets/dog.webp";
import friends from "@/assets/friends.webp";
import lake from "@/assets/lake.webp";
import surf from "@/assets/surf.webp";
import styles from "./auth.module.css";

const prints = [friends, dog, lake, surf];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <Image src={logoIcon} alt="" width={34} height={34} />
          Memo
        </Link>
      </header>

      {/* Same photo prints as the landing page. Decoration only. */}
      <div className={styles.photos} aria-hidden="true">
        <div className={styles.pile}>
          {prints.map((src) => (
            <div key={src.src} className={styles.print}>
              <Image src={src} alt="" loading="eager" unoptimized />
            </div>
          ))}
        </div>
      </div>

      <main className={styles.form}>
        <p className={styles.tip}>
          <strong>First time?</strong> On Google&apos;s permission screen, tick the Google Drive box, then choose <strong>Continue</strong>.
          Memo can only access files you use with it.
        </p>
        {children}
      </main>
    </div>
  );
}
