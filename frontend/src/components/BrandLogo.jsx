export function BrandLogo({ size = 36 }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id="phcGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#0ea5e9" />
                    <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
            </defs>
            <rect width="40" height="40" rx="11" fill="url(#phcGrad)" />
            <path
                d="M17 10.5C17 9.67157 17.6716 9 18.5 9H21.5C22.3284 9 23 9.67157 23 10.5V17H29.5C30.3284 17 31 17.6716 31 18.5V21.5C31 22.3284 30.3284 23 29.5 23H23V29.5C23 30.3284 22.3284 31 21.5 31H18.5C17.6716 31 17 30.3284 17 29.5V23H10.5C9.67157 23 9 22.3284 9 21.5V18.5C9 17.6716 9.67157 17 10.5 17H17V10.5Z"
                fill="white"
                fillOpacity="0.95"
            />
            <path
                d="M11 20H15.5L17.5 16.5L20 24L22.5 18L24.5 20H29"
                stroke="#0284c7"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

