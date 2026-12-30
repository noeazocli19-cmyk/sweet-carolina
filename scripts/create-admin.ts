// Création sécurisée du premier administrateur : aucun identifiant n'est codé en dur.
// Usage :
//   pnpm admin:create                     (invite interactive)
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... pnpm admin:create
import { PrismaClient } from '@prisma/client';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const prisma = new PrismaClient();
const hashPassword = (pw: string) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
};
const strongEnough = (pw: string) => pw.length >= 10 && /[A-Z]/.test(pw) && /[0-9]/.test(pw);

async function ask(q: string, hidden = false) {
  const rl = createInterface({ input: stdin, output: stdout });
  if (!hidden) return (await rl.question(q)).trim();
  // Mot de passe saisi sans écho
  return (await new Promise<string>((resolve) => {
    const w = stdout.write.bind(stdout);
    (stdout as unknown as { write: typeof w }).write = () => true;
    rl.once('close', () => ((stdout as unknown as { write: typeof w }).write = w));
    rl.question(q).then((a) => resolve(a));
  })).trim();
}

async function main() {
  let email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  let password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('Création d\'un compte administrateur SWEET CAROLINA');
    if (!email) email = (await ask('Adresse e-mail : ')).toLowerCase();
    if (!password) password = await ask('Mot de passe (10 caractères, 1 majuscule, 1 chiffre) : ', true);
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('E-mail invalide.');
  if (!password || !strongEnough(password)) throw new Error('Mot de passe trop faible (10 caractères, 1 majuscule, 1 chiffre minimum).');
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== 'ADMIN') throw new Error('Un compte client utilise déjà cette adresse.');
    console.log('Cet administrateur existe déjà. Utilisez « Modifier le mot de passe » dans l\'administration.');
    return;
  }
  await prisma.user.create({ data: { email, passwordHash: hashPassword(password), role: 'ADMIN', name: process.env.ADMIN_NAME || 'Administrateur' } });
  console.log(`✔ Administrateur créé : ${email}`);
}

main()
  .catch((e) => {
    console.error('✖', e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
