import fs from "node:fs";
import { fileURLToPath } from "node:url";

const sourceFile = (name) => fileURLToPath(new URL(`src/${name}`, import.meta.url));
const licenseText = (name) => fs.readFileSync(sourceFile(`fonts/${name}`), "utf8").trim();

/** Roboto and Roboto Mono, as the names in the font files say. */
const roboto = (name, version, year, url) => ({
  name,
  version,
  license: "Apache-2.0",
  url,
  text: `Copyright ${year} Google Inc. All Rights Reserved.\n\n${licenseText("Roboto-Apache-2.0.txt")}`,
});

/** The fonts' notices for the <bundle>.LICENSE.txt files (thirdPartyLicenses), by module. */
export const fontLicenses = {
  [sourceFile("vfs_fonts.js")]: [
    roboto("Roboto", "2.137", 2011, "https://github.com/googlefonts/roboto"),
    roboto("Roboto Mono", "2.000985", 2015, "https://github.com/googlefonts/RobotoMono"),
  ],
  [sourceFile("fonts/montserrat.js")]: [
    {
      name: "Montserrat",
      version: "9.000",
      license: "OFL-1.1",
      url: "https://github.com/JulietaUla/Montserrat",
      text: licenseText("Montserrat-OFL.txt"),
    },
  ],
};
