// require('dotenv').config();
// const mongoose = require('mongoose');
// const bcrypt = require('bcryptjs');
// const User = require('./models/User');
// const University = require('./models/University');

// const seed = async () => {
//   await mongoose.connect(process.env.MONGODB_URI);
//   console.log('🔌 Connected to MongoDB');

//   // Check if already seeded
//   const existing = await University.findOne({ code: process.env.DEFAULT_UNI_CODE });
//   if (existing) {
//     console.log('✅ Already seeded. University code:', existing.code);
//     process.exit(0);
//   }

//   // Create University
//   const university = await University.create({
//     name: process.env.DEFAULT_UNI_NAME || 'Demo University',
//     code: process.env.DEFAULT_UNI_CODE || 'UNIV2025',
//     address: '123 University Road, Academic City',
//     email: 'singhpreetinder2005@gmail.com',
//     phone: '+1-234-567-8900',
//     activeSession: '2024-2025',
//   });
//   console.log('🏫 University created:', university.name, '| Code:', university.code);

//   // Create Admin
//   const adminExists = await User.findOne({ email: process.env.ADMIN_EMAIL });
//   if (!adminExists) {
//     await User.create({
//       name: process.env.ADMIN_NAME || 'Super Admin',
//       email: process.env.ADMIN_EMAIL,
//       password: process.env.ADMIN_PASSWORD,
//       role: 'admin',
//       universityCode: university.code,
//       isVerified: true,
//       isActive: true,
//     });
//     console.log('👤 Admin created:', process.env.ADMIN_EMAIL);
//   }

//   console.log('\n🎉 Seed complete!');
//   console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
//   console.log('  University Code :', university.code);
//   console.log('  Admin Email     :', process.env.ADMIN_EMAIL);
//   console.log('  Admin Password  :', process.env.ADMIN_PASSWORD);
//   console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
//   process.exit(0);
// };

// seed().catch(e => { console.error(e); process.exit(1); });


// require('dotenv').config();
// const mongoose = require('mongoose');
// const bcrypt = require('bcryptjs');
// const User = require('./models/User');
// const University = require('./models/University');

// const NEW_ADMIN_EMAIL = 'inder77661@gmail.com';

// const seed = async () => {
//   await mongoose.connect(process.env.MONGODB_URI);
//   console.log('🔌 Connected to MongoDB');

//   // Find the university by code
//   const existing = await University.findOne({ code: process.env.DEFAULT_UNI_CODE });
//   if (!existing) {
//     console.log('❌ University not found for code:', process.env.DEFAULT_UNI_CODE);
//     process.exit(1);
//   }

//   console.log('✅ University found:', existing.name, '| Code:', existing.code);

//   // Find the admin for this university
//   const admin = await User.findOne({ universityCode: existing.code, role: 'admin' });

//   if (admin) {
//     if (admin.email !== NEW_ADMIN_EMAIL) {
//       // Check if another user already has this email
//       const conflict = await User.findOne({ email: NEW_ADMIN_EMAIL });
//       if (conflict && conflict._id.toString() !== admin._id.toString()) {
//         console.log('⚠️ Another user already has this email. Deleting old admin and recreating...');
//         await User.deleteOne({ _id: admin._id });
//         const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
//         await User.create({
//           name: process.env.ADMIN_NAME || 'Super Admin',
//           email: NEW_ADMIN_EMAIL,
//           password: hashedPassword,
//           role: 'admin',
//           universityCode: existing.code,
//           isVerified: true,
//           isActive: true,
//         });
//         console.log('👤 Admin recreated with new email:', NEW_ADMIN_EMAIL);
//       } else {
//         admin.email = NEW_ADMIN_EMAIL;
//         await admin.save();
//         console.log('👤 Admin email updated:', admin.email);
//       }
//     } else {
//       console.log('✅ Admin already has the correct email:', admin.email);
//     }
//   } else {
//     console.log('⚠️ No admin found, creating one...');
//     const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
//     await User.create({
//       name: process.env.ADMIN_NAME || 'Super Admin',
//       email: NEW_ADMIN_EMAIL,
//       password: hashedPassword,
//       role: 'admin',
//       universityCode: existing.code,
//       isVerified: true,
//       isActive: true,
//     });
//     console.log('👤 Admin created with new email:', NEW_ADMIN_EMAIL);
//   }

//   console.log('\n🎉 Admin email update complete!');
//   console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
//   console.log('  University Code :', existing.code);
//   console.log('  Admin Email     :', NEW_ADMIN_EMAIL);
//   console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
//   process.exit(0);
// };

// seed().catch(e => { console.error(e); process.exit(1); });

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const University = require('./models/University');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // ─── Super Admin ──────────────────────────────────────────────────
    const superAdminExists = await User.findOne({ role: 'superadmin' });
    if (!superAdminExists) {
      await User.create({
        name: process.env.SUPER_ADMIN_NAME || 'Super Admin',
        email: process.env.SUPER_ADMIN_EMAIL || 'superadmin@uniconnect.com',
        password: process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123',
        role: 'superadmin',
        universityCode: '',
        isVerified: true,
        isApproved: true,
        isActive: true,
      });
      console.log('✅ Super admin created');
      console.log(`   Email: ${process.env.SUPER_ADMIN_EMAIL || 'superadmin@uniconnect.com'}`);
      console.log(`   Password: ${process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123'}`);
    } else {
      console.log('ℹ️  Super admin already exists');
    }

    // ─── Default University ───────────────────────────────────────────
    const uniCode = process.env.DEFAULT_UNI_CODE || 'UNIV2024';
    let university = await University.findOne({ code: uniCode });
    if (!university) {
      university = await University.create({
        name: process.env.DEFAULT_UNI_NAME || 'Demo University',
        code: uniCode,
        activeSession: '2024-2025',
        address: 'Demo City',
        email: process.env.ADMIN_EMAIL || 'admin@university.edu',
      });
      console.log(`✅ University created: ${university.name} (${uniCode})`);
    }

    // ─── Default Admin ────────────────────────────────────────────────
    const adminExists = await User.findOne({ role: 'admin', universityCode: uniCode });
    if (!adminExists) {
      await User.create({
        name: process.env.ADMIN_NAME || 'Admin',
        email: process.env.ADMIN_EMAIL || 'admin@university.edu',
        password: process.env.ADMIN_PASSWORD || 'Admin@123',
        role: 'admin',
        universityCode: uniCode,
        isVerified: true,
        isApproved: true,
        isActive: true,
      });
      console.log(`✅ Admin created`);
      console.log(`   Email: ${process.env.ADMIN_EMAIL || 'admin@university.edu'}`);
      console.log(`   Password: ${process.env.ADMIN_PASSWORD || 'Admin@123'}`);
      console.log(`   University Code: ${uniCode}`);
    }

    console.log('\n🎓 UniConnect seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();