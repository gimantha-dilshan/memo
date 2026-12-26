import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Check, Download, FolderOpen, Heart, Plus, Trash2 } from "lucide-react";
import logoIcon from "@/app/icon.png";
import friends from "@/assets/friends.webp";
import lake from "@/assets/lake.webp";
import Preview from "./Preview";
import "./landing.css";

const features = [
  [FolderOpen, "Albums", "Group photos and videos into albums by trip, event or person. Each album is a folder in your Drive."],
  [Heart, "Favourites", "Tap the heart on a photo to keep it in Favourites, right alongside your other best shots."],
  [Download, "Downloads", "Save one photo or a selection to your device, in original quality."],
  [Trash2, "Trash", "Restore a photo or video while it is still in your Google Drive trash."],
] as const;

const faqs = [
  ["Will my existing Drive photos appear?", "Only photos and videos you upload through Memo appear here. Adding files directly to My Gallery in Drive will not add them to Memo."],
  ["What if I skipped the Drive permission?", "Choose Connect Google Drive in Memo. When Google asks again, tick the box for Google Drive files and choose Continue."],
  ["Is Memo free to start?", "Yes. There is no credit card to add. Your files use the storage in your Google account."],
  ["Can I use Memo on my phone?", "Yes. Open Memo in your mobile browser and sign in with the same account you use on your computer."],
  ["Where are my files stored?", "In your own Google Drive, inside a folder called My Gallery. Memo can only see the files it uploaded there."],
  ["Can I download several photos at once?", "Yes. Select the photos you want, then choose Download. Your browser may ask you to allow multiple downloads."],
  ["How do I sign out on another device?", "Open Settings and look under Account and devices. In Security, end the session for the device you no longer use."],
];

function Brand() {
  return (
    <a href="#top" className="memo-brand">
      <Image src={logoIcon} alt="" width={36} height={36} loading="eager" />Memo
    </a>
  );
}

function Sections() {
  return (
    <div className="memo-links">
      <a href="#setup">How it works</a>
      <a href="#features">Features</a>
      <a href="#faq">FAQ</a>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="landing-root" id="top">
      {/* ── NAV ── */}
      <nav className="wrap">
        <Brand />
        <Sections />
        <div className="account">
          <Link href="/sign-in">Sign in</Link>
          <Link className="pill" href="/sign-up">Get started</Link>
        </div>
      </nav>

      <main>
        {/* ── HERO ── */}
        <section className="intro">
          <h1>Your photos,<br />your <span>Drive.
            <svg viewBox="0 0 260 20" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 15Q113 -6 251 9Q261 11 254 14Q136 6 6 20Q0 20 3 15" />
            </svg>
          </span></h1>
          <p>Memo turns your Google Drive into a private gallery for the photos and videos you upload.</p>
          <Link href="/sign-up" className="pill primary">Get started free <ArrowUpRight size={20} /></Link>
          <a className="first-time" href="#setup">First time? See which box to tick on Google</a>
          <Preview />
        </section>

        {/* ── HOW IT WORKS ── */}
        <section className="wrap split guide" id="setup">
          <div>
            <h2>Connect your Google Drive.</h2>
            <ol>
              <li>Choose <strong>Get started</strong> and sign in with the Google account you want to use.</li>
              <li>On Google’s screen, <strong>tick the box</strong> next to Google Drive, then choose <strong>Continue</strong>.</li>
              <li>Choose <strong>Upload</strong> in Memo and pick your first photos or videos.</li>
            </ol>
          </div>
          <figure>
            <div className="permission">
              <strong>Select what spinegrid.click can access</strong>
              <div>
                <svg aria-hidden="true" viewBox="0 0 24 22" width="24" height="22">
                  <path fill="#0f9d58" d="M0 15 8 1h8L4 22Z"/>
                  <path fill="#fbbc04" d="M8 1h8l8 14h-8Z"/>
                  <path fill="#4285f4" d="M8 15h16l-4 7H4Z"/>
                </svg>
                See, edit, create and delete only the specific Google Drive files that you use with this app.
                <Check aria-hidden="true" size={23} strokeWidth={3} />
              </div>
            </div>
            <figcaption>Example of Google’s permission screen. Google may show Memo’s domain, <strong>spinegrid.click</strong>. This permission only covers files you use with Memo.</figcaption>
          </figure>
        </section>

        <section className="wrap split storage">
          <h2>Where do uploads go?</h2>
          <p>Memo creates a folder called <strong>My Gallery</strong> in your Google Drive. Each album is a folder inside it. Uploads use your Google storage. Files you add directly in Drive won’t appear in Memo.</p>
        </section>

        {/* ── FEATURES ── */}
        <section id="features" className="wrap split">
          <h2>Organise your gallery.</h2>
          <div>
            {features.map(([Icon, title, copy]) => (
              <div className="feature" key={title}>
                <Icon aria-hidden size={26} />
                <div><h3>{title}</h3><p>{copy}</p></div>
              </div>
            ))}
          </div>
        </section>

        {/* ── DEVICE SHOWCASE ── */}
        <section className="wrap spread">
          <Image src={friends} alt="Friends watching the sunset together" unoptimized />
          <div>
            <h2>From your phone to the big screen.</h2>
            <p>Upload a photo on the way home. Sign in on your laptop to see it in the same gallery.</p>
          </div>
        </section>

        {/* ── SECURITY ── */}
        <section id="security" className="wrap spread reverse">
          <Image src={lake} alt="A wooden boat facing the mountains across a lake" unoptimized />
          <div>
            <h2>Choose who stays signed in.</h2>
            <p>Left your account open on a shared computer? Open Settings on your phone. Under Account and devices, find the computer in Security and sign it out.</p>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="wrap split">
          <div>
            <h2>Questions?</h2>
            <a href="mailto:contact@spinegrid.click">Contact us</a>
          </div>
          <div>
            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<Plus aria-hidden size={21} /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="closing">
          <h2>Give your memories a home.</h2>
          <Link href="/sign-up" className="pill primary">Create your free gallery <ArrowUpRight size={20} /></Link>
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer className="wrap">
        <Brand />
        <Sections />
        <div className="memo-links">
          <Link href="/privacy">Privacy</Link>
          <Link href="/tos">Terms</Link>
        </div>
        <small>© {new Date().getFullYear()} Memo by SpineGrid</small>
      </footer>
    </div>
  );
}
