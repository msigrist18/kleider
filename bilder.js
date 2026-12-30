// Gezeichnete Kleider: für Ideen (Teile, die noch fehlen) und für die Beispielkleider.

import { hexToRgb } from './farben.js';

const FORM = {
  bluse: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M74 22 L100 40 L126 22 L150 30 C160 36 166 48 170 66 L184 148 L164 154 L146 84 C144 110 146 136 150 172 C118 180 82 180 50 172 C54 136 56 110 54 84 L36 154 L16 148 L30 66 C34 48 40 36 50 30 Z"/><path fill="${s}" d="M146 84 C144 110 146 136 150 172 C142 174 134 176 126 177 C134 146 138 114 140 78 Z M54 84 C56 110 54 136 50 172 L60 174 C62 142 62 110 58 72 Z"/><path fill="${f}" stroke="${n}" stroke-width="1.4" d="M74 22 L62 33 L84 54 L100 40 Z M126 22 L138 33 L116 54 L100 40 Z"/><path fill="none" stroke="${n}" stroke-width="1.3" d="M96 44 L96 177 M106 45 L106 177 M19 137 L39 143 M181 137 L161 143"/><g fill="${n}"><circle cx="101" cy="66" r="2"/><circle cx="101" cy="90" r="2"/><circle cx="101" cy="114" r="2"/><circle cx="101" cy="138" r="2"/><circle cx="101" cy="162" r="2"/></g>`,
  shirt: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M72 24 C82 40 118 40 128 24 L148 31 L174 74 L153 86 L142 68 C138 96 140 122 146 164 C116 171 84 171 54 164 C60 122 62 96 58 68 L47 86 L26 74 L52 31 Z"/><path fill="${s}" d="M142 68 C138 96 140 122 146 164 L128 168 C130 134 130 104 136 60 Z M58 68 C62 96 60 122 54 164 L62 166 C67 132 67 100 62 60 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M68 26 C79 48 121 48 132 26 M55 158 C84 165 116 165 145 158 M31 71 L50 82 M169 71 L150 82"/>`,
  streifen: (f, k, n, s) => `<path fill="#FFFFFF" stroke="rgba(18,53,78,.45)" stroke-width="1.4" d="M72 24 C82 40 118 40 128 24 L148 31 L174 74 L153 86 L142 68 C138 96 140 122 146 164 C116 171 84 171 54 164 C60 122 62 96 58 68 L47 86 L26 74 L52 31 Z"/><path fill="none" stroke="${f}" stroke-width="5" d="M44 46 C80 52 120 52 156 46 M37 58 C80 65 120 65 163 58 M59 71 C84 77 116 77 141 71 M61 84 C84 90 116 90 139 84 M61 97 C84 103 116 103 139 97 M61 110 C84 116 116 116 139 110 M60 123 C84 129 116 129 140 123 M58 136 C84 142 116 142 142 136 M57 149 C84 155 116 155 143 149"/><path fill="none" stroke="${f}" stroke-width="5" d="M31 68 L54 78 M169 68 L146 78"/><path fill="none" stroke="${f}" stroke-width="2" d="M68 26 C79 48 121 48 132 26"/><path fill="rgba(10,20,30,.08)" d="M142 68 C138 96 140 122 146 164 L128 168 C130 134 130 104 136 60 Z"/>`,
  pulli: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M70 26 C84 38 116 38 130 26 L154 34 C170 42 178 60 182 84 L193 156 C186 164 176 166 168 162 L152 98 C152 122 155 148 155 176 C120 185 80 185 45 176 C45 148 48 122 48 98 L32 162 C24 166 14 164 7 156 L18 84 C22 60 30 42 46 34 Z"/><path fill="${s}" d="M152 98 C152 122 155 148 155 176 L132 181 C138 146 142 112 144 74 Z M48 98 C48 122 45 148 45 176 L58 179 C60 146 58 112 54 76 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M65 28 C80 50 120 50 135 28 M45 164 C80 173 120 173 155 164 M10 146 L34 152 M190 146 L166 152"/><path fill="none" stroke="${n}" stroke-width="1" d="M56 169 L56 178 M68 171 L68 180 M80 172 L80 182 M92 173 L92 183 M104 173 L104 183 M116 172 L116 182 M128 171 L128 181 M140 169 L140 179"/>`,
  jacke: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M66 23 C84 30 116 30 134 23 C138 70 134 130 131 178 C112 182 88 182 69 178 C66 130 62 70 66 23 Z"/><path fill="rgba(10,20,30,.2)" d="M66 23 C84 30 116 30 134 23 C138 70 134 130 131 178 C112 182 88 182 69 178 C66 130 62 70 66 23 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M66 35 C84 43 116 43 134 35"/><path fill="${f}" stroke="${k}" stroke-width="1.4" d="M66 23 C62 70 68 120 70 186 C58 187 48 185 40 182 C42 148 47 122 47 96 L31 164 L8 158 L20 78 C24 54 32 38 46 31 Z M134 23 C138 70 132 120 130 186 C142 187 152 185 160 182 C158 148 153 122 153 96 L169 164 L192 158 L180 78 C176 54 168 38 154 31 Z"/><path fill="${s}" d="M47 96 C47 122 42 148 40 182 L50 185 C54 148 56 112 53 70 Z M153 96 C153 122 158 148 160 182 L150 185 C146 148 144 112 147 70 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M58 26 C54 70 60 120 62 187 M142 26 C146 70 140 120 138 187 M11 146 L34 152 M189 146 L166 152"/><g fill="${n}"><circle cx="134" cy="84" r="2.2"/><circle cx="135" cy="112" r="2.2"/><circle cx="134" cy="140" r="2.2"/><circle cx="134" cy="168" r="2.2"/></g>`,
  jeans: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M62 14 L138 14 L147 62 C149 112 143 170 138 230 L111 230 L101 88 L99 88 L89 230 L62 230 C57 170 51 112 53 62 Z"/><path fill="${s}" d="M99 88 L89 230 L80 230 C84 180 88 130 90 84 Z M147 62 C149 112 143 170 138 230 L128 230 C134 170 140 112 138 52 Z"/><path fill="none" stroke="${n}" stroke-width="1.5" d="M60 26 L140 26 M100 26 L100 88 M100 62 C108 60 110 50 110 26 M58 38 C70 46 78 40 80 26 M142 38 C130 46 122 40 120 26 M63 222 L89 222 M111 222 L137 222"/><circle cx="100" cy="20" r="2.4" fill="${n}"/>`,
  hose: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M65 14 L135 14 L146 56 C154 112 162 172 168 228 L110 231 L101 92 L99 92 L90 231 L32 228 C38 172 46 112 54 56 Z"/><path fill="${s}" d="M99 92 L90 231 L74 230 C82 180 88 130 90 84 Z M146 56 C154 112 162 172 168 228 L152 229 C150 170 146 112 136 48 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M62 27 L138 27 M100 27 L100 92 M80 28 C76 100 66 170 60 229 M120 28 C124 100 134 170 140 229"/>`,
  rock: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M68 14 L132 14 L135 28 C146 90 162 160 174 212 C160 222 148 216 138 222 C126 229 114 222 100 228 C86 222 74 229 62 222 C52 216 40 222 26 212 C38 160 54 90 65 28 Z"/><path fill="${s}" d="M84 29 C80 100 70 170 62 222 C52 216 48 218 42 219 C56 160 70 90 78 29 Z M108 29 C112 100 118 170 122 224 C114 223 108 225 100 228 C102 160 102 90 100 29 Z M126 29 C136 90 150 160 164 217 C154 219 146 218 138 222 C132 160 126 90 120 29 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M65 28 L135 28"/>`,
  bleistift: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M67 14 L133 14 C144 42 149 68 147 98 C146 136 142 172 138 210 L62 210 C58 172 54 136 53 98 C51 68 56 42 67 14 Z"/><path fill="${s}" d="M133 14 C144 42 149 68 147 98 C146 136 142 172 138 210 L124 210 C132 160 138 90 124 28 Z M67 27 C60 50 57 74 58 98 C59 136 62 172 66 210 L62 210 C58 172 54 136 53 98 C51 68 55 46 63 27 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M62 28 L138 28 M84 29 L81 56 M116 29 L119 56 M63 203 L137 203"/>`,
  kleid: (f, k, n, s) => `<path fill="${f}" stroke="${k}" stroke-width="1.4" d="M74 14 L82 14 C84 32 91 42 100 42 C109 42 116 32 118 14 L126 14 C127 36 133 48 140 54 C136 72 131 84 130 98 C144 144 160 186 168 220 C154 230 144 224 134 229 C122 234 112 228 100 233 C88 228 78 234 66 229 C56 224 46 230 32 220 C40 186 56 144 70 98 C69 84 64 72 60 54 C67 48 73 36 74 14 Z"/><path fill="${s}" d="M84 100 C80 150 72 194 66 229 C58 225 52 226 46 226 C58 184 72 140 78 100 Z M106 100 C112 150 118 194 122 231 C114 229 108 230 100 233 C102 188 102 140 98 100 Z M124 100 C136 140 150 184 160 224 C150 227 142 225 134 229 C130 186 124 140 118 100 Z"/><path fill="none" stroke="${n}" stroke-width="1.4" d="M70 99 L130 99 M70 91 C90 94 110 94 130 91"/>`,
};

export function zeichnung(form, farbe) {
  const [r, g, b] = hexToRgb(farbe), hell = 0.3 * r + 0.59 * g + 0.11 * b, dunkel = hell < 75;
  const kante = hell > 200 ? 'rgba(18,53,78,.45)' : 'rgba(10,20,30,.28)';
  const naht = dunkel ? 'rgba(255,255,255,.42)' : 'rgba(10,20,30,.34)';
  const schatten = dunkel ? 'rgba(255,255,255,.09)' : 'rgba(10,20,30,.10)';
  return `<svg viewBox="0 0 200 240" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${(FORM[form] || FORM.shirt)(farbe, kante, naht, schatten)}</svg>`;
}

export function formFuer({ art, sitz, stoff }) {
  if (art === 'Oberteil') return stoff === 'Gestreift' ? 'streifen' : sitz === 'Eng' ? 'shirt' : sitz === 'Locker' ? 'pulli' : 'bluse';
  if (art === 'Hose') return sitz === 'Eng' ? 'jeans' : 'hose';
  if (art === 'Rock') return sitz === 'Eng' ? 'bleistift' : 'rock';
  return art === 'Kleid' ? 'kleid' : 'jacke';
}

// Zum Ausprobieren, bevor der eigene Schrank drin ist
const B = (id, form, art, sitz, farben, stoff = 'Einfarbig', anlass = ['Lässig', 'Schön'], saison = 'Immer') => ({ id: 'beispiel-' + id, beispiel: true, form, art, sitz, farben, stoff, anlass, saison });
export const BEISPIELE = [
  B('01', 'bluse', 'Oberteil', 'Mittel', ['#97ACC8']),
  B('02', 'rock', 'Rock', 'Locker', ['#437742']),
  B('03', 'streifen', 'Oberteil', 'Eng', ['#FFFFFF', '#064F6E'], 'Gestreift', ['Lässig']),
  B('04', 'jeans', 'Hose', 'Eng', ['#5A82B3'], 'Jeans', ['Lässig']),
  B('05', 'jacke', 'Jacke', 'Locker', ['#F5ECC2']),
  B('06', 'kleid', 'Kleid', 'Mittel', ['#005B8D'], 'Einfarbig', ['Schön']),
  B('07', 'pulli', 'Oberteil', 'Locker', ['#EBD3A2']),
  B('08', 'bleistift', 'Rock', 'Eng', ['#7C4226']),
  B('09', 'bluse', 'Oberteil', 'Mittel', ['#FFFFFF']),
  B('10', 'hose', 'Hose', 'Locker', ['#004F46']),
  B('11', 'shirt', 'Oberteil', 'Eng', ['#111314'], 'Einfarbig', ['Lässig']),
  B('12', 'jacke', 'Jacke', 'Mittel', ['#4B3317']),
  B('13', 'pulli', 'Oberteil', 'Locker', ['#12354E']),
  B('14', 'hose', 'Hose', 'Locker', ['#111314']),
  B('15', 'shirt', 'Oberteil', 'Eng', ['#005B8D']),
];
