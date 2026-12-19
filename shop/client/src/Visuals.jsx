// Paint tin and living room illustrations that take a shade colour.
export function Tin({ hex = '#3d4a7a', label = 'Varna' }) {
  return (<svg className="tin" viewBox="0 0 200 240" aria-hidden="true"><defs><linearGradient id="mt" x1="0" x2="1"><stop offset="0" stopColor="#9aa3a8" /><stop offset=".35" stopColor="#e9edef" /><stop offset=".7" stopColor="#b7bfc4" /><stop offset="1" stopColor="#8b949a" /></linearGradient></defs>
    <rect width="200" height="240" fill="#e6efe1" />
    <ellipse cx="100" cy="214" rx="66" ry="9" fill="#000" opacity=".15" />
    <rect x="40" y="70" width="120" height="140" rx="8" fill="url(#mt)" />
    <rect x="46" y="100" width="108" height="76" fill="#fff" />
    <rect x="46" y="100" width="108" height="14" fill={hex} className="wall" />
    <text x="100" y="146" textAnchor="middle" fontFamily="Bricolage Grotesque,sans-serif" fontWeight="800" fontSize="20" fill="#17201b">AHPL</text>
    <circle cx="100" cy="162" r="5" fill={hex} className="wall" />
    <ellipse cx="100" cy="70" rx="62" ry="12" fill="#c9d0d4" />
    <ellipse cx="100" cy="68" rx="52" ry="8" fill={hex} className="wall" />
    <path d="M80 68c0 16 6 20 10 20s6-8 4-20z" fill={hex} className="wall" />
    <path d="M80 50c0-10 40-10 40 0" stroke="#7d868b" strokeWidth="5" fill="none" /></svg>);
}
export function Room({ hex }) {
  return (<svg viewBox="0 0 640 640" role="img" aria-label="Living room painted in the chosen colour" style={{ width: '100%', height: '100%' }} preserveAspectRatio="xMidYMid slice">
    <rect className="wall" width="640" height="470" fill={hex} /><rect y="470" width="640" height="170" fill="#c9b79c" /><rect y="462" width="640" height="10" fill="#fff" opacity=".85" />
    <rect x="395" y="90" width="170" height="210" rx="4" fill="#fff" /><rect x="405" y="100" width="150" height="190" fill="#cfe6f0" /><path d="M480 100v190M405 195h150" stroke="#fff" strokeWidth="6" />
    <rect x="60" y="110" width="120" height="150" fill="#fff" opacity=".92" /><rect x="72" y="122" width="96" height="126" fill="#e9b949" /><circle cx="120" cy="185" r="30" fill="#fff" opacity=".6" />
    <rect x="90" y="375" width="300" height="100" rx="18" fill="#2c3338" /><rect x="70" y="395" width="50" height="80" rx="16" fill="#2c3338" /><rect x="360" y="395" width="50" height="80" rx="16" fill="#2c3338" /><rect x="120" y="360" width="110" height="60" rx="14" fill="#e9b949" /><rect x="250" y="365" width="100" height="55" rx="14" fill="#f3f4f2" />
    <rect x="510" y="420" width="60" height="60" rx="6" fill="#8a5a3a" /><path d="M540 420c-30-40-20-80 0-100 20 20 30 60 0 100z" fill="#4f8a5b" /><path d="M540 420c30-30 45-60 28-90-25 18-34 52-28 90z" fill="#6aa876" />
    <ellipse cx="260" cy="560" rx="200" ry="26" fill="#000" opacity=".08" /></svg>);
}
