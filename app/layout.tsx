import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
 title:"ConnectFlow • Client finder",
 description:"Discover recent requests for your product, save promising clients and prepare a reply.",
 icons:{icon:"/favicon.svg"}
}
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body>{children}</body></html>
}
