export interface SuperAdminSeedData {
  email: string;
}

export const superAdminSeed: SuperAdminSeedData = {
  email: process.env.SUPER_ADMIN_EMAIL || "admin@wokka.site",
};
