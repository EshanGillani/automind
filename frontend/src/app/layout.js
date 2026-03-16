import "./globals.css";
import { Toaster } from "react-hot-toast";
import HydrationProvider from "@/components/HydrationProvider";
import { Space_Grotesk } from "next/font/google";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

export const metadata = {
  title: "AutoMind — Self-Driving Car Learning Game",
  description: "Master autonomous vehicle technology through bite-sized lessons, quizzes, and gamified rewards.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={spaceGrotesk.variable}>
      <body>
        <HydrationProvider>
          {children}
        </HydrationProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: { background: "#13131f", color: "#fff", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "14px", fontSize: "14px" },
          }}
        />
      </body>
    </html>
  );
}
