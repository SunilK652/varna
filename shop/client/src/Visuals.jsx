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
const Shade = ({ id }) => (<defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".2" /></linearGradient></defs>);
const svgProps = { viewBox: '0 0 640 640', style: { width: '100%', height: '100%', display: 'block' } };

export function Room({ hex }) {
  return (<svg {...svgProps} role="img" aria-label="Living room painted in the chosen colour"><Shade id="gl" />
    <rect className="wall" width="640" height="470" fill={hex} /><rect width="640" height="470" fill="url(#gl)" />
    <rect y="470" width="640" height="170" fill="#c9b79c" /><rect y="462" width="640" height="10" fill="#fff" opacity=".9" />
    <rect x="395" y="90" width="170" height="210" rx="4" fill="#fff" /><rect x="405" y="100" width="150" height="190" fill="#cfe6f0" /><path d="M480 100v190M405 195h150" stroke="#fff" strokeWidth="6" />
    <rect x="60" y="110" width="120" height="150" fill="#fff" opacity=".92" /><rect x="72" y="122" width="96" height="126" fill="#e9b949" /><circle cx="120" cy="185" r="30" fill="#fff" opacity=".6" />
    <rect x="90" y="375" width="300" height="100" rx="18" fill="#2c3338" /><rect x="70" y="395" width="50" height="80" rx="16" fill="#2c3338" /><rect x="360" y="395" width="50" height="80" rx="16" fill="#2c3338" /><rect x="120" y="360" width="110" height="60" rx="14" fill="#e9b949" /><rect x="250" y="365" width="100" height="55" rx="14" fill="#f3f4f2" />
    <rect x="510" y="420" width="60" height="60" rx="6" fill="#8a5a3a" /><path d="M540 420c-30-40-20-80 0-100 20 20 30 60 0 100z" fill="#4f8a5b" /><path d="M540 420c30-30 45-60 28-90-25 18-34 52-28 90z" fill="#6aa876" />
    <ellipse cx="260" cy="560" rx="200" ry="26" fill="#000" opacity=".08" /></svg>);
}

export function Bedroom({ hex }) {
  return (<svg {...svgProps} role="img" aria-label="Bedroom painted in the chosen colour"><Shade id="gb" />
    <rect className="wall" width="640" height="460" fill={hex} /><rect width="640" height="460" fill="url(#gb)" />
    <rect y="460" width="640" height="180" fill="#b9a07c" /><rect y="452" width="640" height="10" fill="#fff" opacity=".9" />
    <rect x="250" y="60" width="140" height="90" fill="#fff" /><rect x="258" y="68" width="124" height="74" fill="#e9d9b0" /><path d="M258 130l40-34 30 22 24-18 30 30z" fill="#7aa37a" />
    <rect x="170" y="170" width="300" height="190" rx="22" fill="#6b4f3a" />
    <rect x="130" y="320" width="380" height="150" rx="18" fill="#f4f1ea" /><rect x="150" y="285" width="150" height="60" rx="16" fill="#fff" /><rect x="340" y="285" width="150" height="60" rx="16" fill="#fff" />
    <rect x="130" y="385" width="380" height="85" rx="14" fill="#2f6f73" /><rect x="130" y="385" width="380" height="14" fill="#fff" opacity=".18" />
    <rect x="50" y="340" width="64" height="120" rx="6" fill="#6b4f3a" /><rect x="526" y="340" width="64" height="120" rx="6" fill="#6b4f3a" />
    <path d="M62 340l12-60h28l12 60z" fill="#f2c14e" /><rect x="86" y="300" width="6" height="40" fill="#555" /><path d="M538 340l12-60h28l12 60z" fill="#f2c14e" /><rect x="562" y="300" width="6" height="40" fill="#555" />
    <rect x="100" y="480" width="440" height="70" rx="35" fill="#e2d6c1" />
    <ellipse cx="320" cy="560" rx="260" ry="26" fill="#000" opacity=".07" /></svg>);
}

export function House({ hex }) {
  return (<svg {...svgProps} role="img" aria-label="House exterior painted in the chosen colour"><Shade id="gh" />
    <rect width="640" height="640" fill="#cfe6f2" /><circle cx="540" cy="90" r="42" fill="#fbe08a" /><ellipse cx="120" cy="100" rx="70" ry="22" fill="#fff" opacity=".8" /><ellipse cx="170" cy="86" rx="46" ry="18" fill="#fff" opacity=".8" />
    <rect y="500" width="640" height="140" fill="#7fae6a" /><path d="M290 640l20-140h20l20 140z" fill="#d9cdb6" />
    <rect x="110" y="250" width="420" height="260" className="wall" fill={hex} /><rect x="110" y="250" width="420" height="260" fill="url(#gh)" />
    <path d="M80 262L320 110l240 152z" fill="#5b4636" /><path d="M80 262L320 110l240 152" fill="none" stroke="#3f2f23" strokeWidth="8" strokeLinejoin="round" />
    <rect x="110" y="500" width="420" height="12" fill="#fff" opacity=".75" />
    <rect x="290" y="380" width="60" height="120" rx="4" fill="#7a4a2b" /><circle cx="338" cy="444" r="4" fill="#f2c14e" />
    <g fill="#fff"><rect x="150" y="320" width="90" height="90" rx="3" /><rect x="400" y="320" width="90" height="90" rx="3" /></g>
    <g fill="#cfe6f0"><rect x="158" y="328" width="74" height="74" /><rect x="408" y="328" width="74" height="74" /></g>
    <g stroke="#fff" strokeWidth="5"><path d="M195 328v74M158 365h74M445 328v74M408 365h74" /></g>
    <rect x="140" y="410" width="110" height="14" fill="#fff" opacity=".85" /><rect x="390" y="410" width="110" height="14" fill="#fff" opacity=".85" />
    <rect x="566" y="400" width="14" height="110" fill="#6b4f3a" /><circle cx="573" cy="380" r="52" fill="#4f8a5b" /><circle cx="548" cy="410" r="34" fill="#5d9c68" />
    <g fill="#d96a8a"><circle cx="130" cy="520" r="9" /><circle cx="160" cy="526" r="9" /><circle cx="470" cy="522" r="9" /><circle cx="500" cy="528" r="9" /></g></svg>);
}
