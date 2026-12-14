/** Rebuild the social layout from the unmodified public portrait. */
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const photo=await sharp(root+'public/assets/leo-leiman/portrait.jpg').resize(540,540).toBuffer();
const layout='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#F2F0E9"/><path d="M52 52H572" stroke="#CAC6BD"/><text x="52" y="99" font-family="Arial,sans-serif" font-size="14" letter-spacing="2" fill="#6C655D">FILM · PERFORMANCE · SOUND</text><g font-family="Arial,sans-serif" font-weight="700" font-size="108" letter-spacing="-7" fill="#181817"><text x="46" y="246">LEO</text><text x="46" y="355">LEIMAN</text></g><text x="52" y="412" font-family="Arial,sans-serif" font-size="22" fill="#B32434">Director · Producer · Actor</text><path d="M52 464H572" stroke="#CAC6BD"/><text x="52" y="516" font-family="Georgia,serif" font-size="24" fill="#55514A">Selected work &amp;</text><text x="52" y="550" font-family="Georgia,serif" font-size="24" fill="#55514A">documentary development</text></svg>';
await sharp(Buffer.from(layout)).composite([{input:photo,left:620,top:45}]).png({compressionLevel:9}).toFile(root+'public/assets/leo-leiman/social.png');
console.log('Built Leo Leiman social image (1200 × 630).');
