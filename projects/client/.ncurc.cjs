const HELD_BELOW = {
  // cf CLI and cloudflare.config.ts replace wrangler.jsonc in 10
  '@sveltejs/adapter-cloudflare': [10, 0],
  // typescript-eslint supports <6.1.0
  typescript: [6, 1],
  // @trakt/api and @ts-rest/core require zod 3
  zod: [4, 0],
};

const isBelow = ({ major, minor }, [maxMajor, maxMinor]) =>
  Number(major) < maxMajor ||
  (Number(major) === maxMajor && Number(minor) < maxMinor);

module.exports = {
  filterResults: (name, { upgradedVersionSemver }) =>
    !HELD_BELOW[name] || isBelow(upgradedVersionSemver, HELD_BELOW[name]),
};
