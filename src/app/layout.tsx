import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Press_Start_2P } from 'next/font/google';
import './globals.css';

const pressStart2P = Press_Start_2P({
    weight: '400',
    subsets: ['latin'],
    variable: '--font-press-start',
    display: 'swap',
});

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    variable: '--font-jetbrains-mono',
    display: 'swap',
});

export const metadata: Metadata = {
    title: 'TRACE — The Art of Investigation',
    description:
        'Every system leaves a trace. Every person has a secret. A story-driven technological investigation RPG set in Nova City, 2032.',
    icons: {
        icon: '/favicon.png',
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={`${pressStart2P.variable} ${inter.variable} ${jetbrainsMono.variable}`}
        >
            <body className="bg-midnight text-cream antialiased selection:bg-teal/30 selection:text-cream">
                {children}
            </body>
        </html>
    );
}
