require("dotenv").config();
const env = process.env;
module.exports = {
  token: env.DISCORD_TOKEN,
  clientId: env.CLIENT_ID,
  guildId: env.GUILD_ID,
  adminRoleId: env.ADMIN_ROLE_ID || "",
  pixKey: env.PIX_KEY || "",
  pixBeneficiary: env.PIX_BENEFICIARY || "ELITE E-SPORTS",
  logoUrl: "https://media.discordapp.net/attachments/1584334467542294572/1584399738449694811/Logo_Elite_em_Gradiente_Turquesa_e_Azul.png?ex=6b29e2be&is=6b28913e&hm=d1d5991765eb2f40d6206854e925193a46678ac0d14ebec4e97e04ae3f2d7edf&format=webp&quality=lossless&width=768&height=768",
  modes: {
    "Tático": { category: env.CAT_TATICO },
    "Mobile": { category: env.CAT_MOBILE },
    "Emulador": { category: env.CAT_EMULADOR },
    "Misto": { category: env.CAT_MISTO },
    "Mobilador": { category: env.CAT_MOBILADOR },
    "Full Soco": { category: env.CAT_FULL_SOCO }
  }
};
