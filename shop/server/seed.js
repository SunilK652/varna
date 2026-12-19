import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { db, setSetting, getSetting } from './db.js';

const P = (slug, name, category, description, image, variants, type = 'standard') => ({ slug, name, category, type, description, image, variants });
const products = [
  P('sugar-free-coffee', 'Sugar free coffee', 'tea-coffee', 'Coffee powder blended with stevia. One teaspoon makes a cup.', 'coffee-50g.jpg', [{ label: '50 g', price: 60, stock: 100 }]),
  P('sugar-free-coffee-sachet', 'Sugar free coffee sachet', 'tea-coffee', 'A 5 g sachet that makes two cups.', 'coffee-sachet.jpg', [{ label: '5 g', price: 10, stock: 300 }]),
  P('sugar-free-tea', 'Sugar free tea', 'tea-coffee', 'Tea powder blended with stevia. One teaspoon makes a cup.', 'tea-100g.jpg', [{ label: '100 g', price: 100, stock: 100 }]),
  P('sugar-free-tea-sachet', 'Sugar free tea sachet', 'tea-coffee', 'An 8 g sachet that makes two cups.', 'tea-sachet.jpg', [{ label: '8 g', price: 10, stock: 300 }]),
  P('no-2-sugar', 'No 2 Sugar', 'sweeteners', 'Stevia sweetener with zero calories, in liquid, powder and tablet forms. Set the real price in the admin portal.', 'no2sugar.jpg', [{ label: 'Small bottle', price: 100, stock: 50 }, { label: 'Large bottle', price: 180, stock: 50 }]),
  P('true-stevia', 'True Stevia', 'sweeteners', 'Zero-calorie stevia liquid in a large family bottle. Set the real price in the admin portal.', 'true-stevia.jpg', [{ label: 'Large bottle', price: 350, stock: 30 }]),
  P('fig-roll', 'Fig roll', 'snacks', 'Fig fruit and stevia, with no added sugar.', 'fig-box.jpg', [{ label: '12 g', price: 15, stock: 200 }, { label: '50 g', price: 60, stock: 100 }, { label: '200 g box', price: 215, stock: 60 }]),
  P('peanut-chikki', 'Peanut chikki', 'snacks', 'Peanut and spirulina chikki sweetened with stevia.', 'chikki.jpg', [{ label: '15 g', price: 10, stock: 300 }]),
  P('lakhadong-turmeric', 'Lakhadong turmeric', 'spices', 'Turmeric from the Jaintia Hills of Meghalaya.', 'turmeric.jpg', [{ label: '100 g', price: 200, stock: 80 }]),
  P('divine-supari', 'Divine health care supari', 'spices', 'Herbal supari in a 20 g jar.', 'supari.jpg', [{ label: '20 g', price: 70, stock: 80 }]),
  P('natural-interior-emulsion', 'Natural interior emulsion', 'paint', 'A smooth, low-odour emulsion for living rooms and bedrooms. Sample product: replace with real paint details.', '', [{ label: '1 L', price: 450, stock: 50 }, { label: '4 L', price: 1650, stock: 40 }, { label: '10 L', price: 3900, stock: 20 }, { label: '20 L', price: 7500, stock: 10 }], 'paint'),
  P('natural-exterior-emulsion', 'Natural exterior emulsion', 'paint', 'Weather-resistant finish for outside walls. Sample product: replace with real paint details.', '', [{ label: '4 L', price: 1850, stock: 30 }, { label: '10 L', price: 4400, stock: 20 }, { label: '20 L', price: 8400, stock: 10 }], 'paint'),
  P('natural-distemper', 'Natural distemper', 'paint', 'A soft matt powder paint you mix with water. Sample product: replace with real paint details.', '', [{ label: '1 kg', price: 120, stock: 100 }, { label: '5 kg', price: 520, stock: 60 }, { label: '20 kg', price: 1900, stock: 20 }], 'paint'),
];
const shades = [['Indigo', 'VR 214', '#3d4a7a'], ['Haldi', 'VR 108', '#e2a829'], ['Neem Teal', 'VR 332', '#2e8b8b'], ['Madder Rose', 'VR 271', '#b5495b'], ['Tulsi Green', 'VR 190', '#8fa58a'], ['Lime Wash', 'VR 005', '#e8e1d4'], ['Clay', 'VR 150', '#b9725a'], ['Sky', 'VR 410', '#9cc3d9']];

export function seed() {
  const has = db.prepare('SELECT COUNT(*) c FROM products').get().c;
  if (!has) {
    const ins = db.prepare('INSERT INTO products(slug,name,category,type,description,image,variants) VALUES(@slug,@name,@category,@type,@description,@image,@variants)');
    db.transaction(() => products.forEach(p => ins.run({ ...p, variants: JSON.stringify(p.variants) })))();
    const si = db.prepare('INSERT INTO shades(name,code,hex) VALUES(?,?,?)');
    db.transaction(() => shades.forEach(s => si.run(...s)))();
  }
  if (getSetting('shipping', null) === null) setSetting('shipping', { flat: 60, freeAbove: 500 });
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const pass = process.env.ADMIN_PASSWORD || 'admin123';
  if (!db.prepare('SELECT 1 FROM admins WHERE email=?').get(email)) {
    db.prepare('INSERT INTO admins(email,password_hash) VALUES(?,?)').run(email, bcrypt.hashSync(pass, 10));
  }
}
if (process.argv[1].endsWith('seed.js')) { seed(); console.log('Seeded'); }
