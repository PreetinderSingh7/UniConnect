const generateUniversityCode = (name) => {
  const prefix = name
    .split(' ')
    .map(w => w[0].toUpperCase())
    .join('')
    .slice(0, 4);
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${suffix}`;
};

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

module.exports = { generateUniversityCode, generateOTP };