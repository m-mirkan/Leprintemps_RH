import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

import Shop from './models/Shop';
import Department from './models/Department';
import Role from './models/Role';
import Employee from './models/Employee';
import User from './models/User';

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log('✅ MongoDB connected');

    // Clean existing data
    await Shop.deleteMany({});
    await Department.deleteMany({});
    await Role.deleteMany({});
    await Employee.deleteMany({});
    await User.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // -----------------------
    // Shops
    // -----------------------
    const shop1 = await Shop.create({
      name: 'Alger Centre',
      city: 'Alger',
      address: '1 Rue Didouche Mourad',
      phone: '021000001',
    });

    const shop2 = await Shop.create({
      name: 'Blida',
      city: 'Blida',
      address: '5 Rue de la Liberté',
      phone: '025000001',
    });

    console.log('✅ Shops created');

    // -----------------------
    // Departments
    // -----------------------
    const caisseDept = await Department.create({
      name: 'Caisse',
      shopId: shop1._id,
      pauseEnabled: true,
    });

    console.log('✅ Departments created');

    // -----------------------
    // Roles
    // -----------------------
    const caissierRole = await Role.create({
      name: 'CAISSIER',
      label: 'Caissier',
      departmentId: caisseDept._id,
    });

    const aideCaissierRole = await Role.create({
      name: 'AIDE_CAISSIER',
      label: 'Aide Caissier',
      departmentId: caisseDept._id,
    });

    console.log('✅ Roles created');

    // -----------------------
    // Employees
    // -----------------------
    const bossEmployee = await Employee.create({
      fullName: 'Ghiles Boudiaf',
      email: 'ghiles@leprintemps.com',
      phone: '0550000001',
      matricule: 'EMP-001',
      joinDate: new Date('2020-01-01'),
      roleId: caissierRole._id,
      shopIds: [], // access all shops
      departmentId: caisseDept._id,
      profile: 'GRADUATED',
      status: 'ACTIVE',
    });

    const respoEmployee = await Employee.create({
      fullName: 'Mohamed Cherfa',
      email: 'mohamed@leprintemps.com',
      phone: '0550000002',
      matricule: 'EMP-002',
      joinDate: new Date('2021-06-01'),
      roleId: caissierRole._id,
      shopIds: [shop1._id], // only shop 1
      departmentId: caisseDept._id,
      profile: 'GRADUATED',
      status: 'ACTIVE',
    });

    await Employee.create({
      fullName: 'Karim Bensaid',
      email: 'karim@leprintemps.com',
      phone: '0550000003',
      matricule: 'EMP-003',
      joinDate: new Date('2022-03-01'),
      roleId: caissierRole._id,
      shopIds: [shop1._id],
      departmentId: caisseDept._id,
      profile: 'STUDENT',
      status: 'ACTIVE',
    });

    await Employee.create({
      fullName: 'Sara Maamar',
      email: 'sara@leprintemps.com',
      phone: '0550000004',
      matricule: 'EMP-004',
      joinDate: new Date('2022-05-01'),
      roleId: aideCaissierRole._id,
      shopIds: [shop1._id],
      departmentId: caisseDept._id,
      profile: 'STUDENT',
      status: 'ACTIVE',
    });

    console.log('✅ Employees created');

    // -----------------------
    // Users
    // -----------------------
    const bossPassword = await bcrypt.hash('boss123', 12);
    await User.create({
      employeeId: bossEmployee._id,
      email: 'ghiles@leprintemps.com',
      password: bossPassword,
      isActive: true,
      permissions: {
        planning:  { view: true, create: true, edit: true, delete: true },
        employees: { view: true, create: true, edit: true, delete: true },
        caisse:    { view: true, create: true, edit: true, delete: true },
        shop:      { view: true, create: true, edit: true, delete: true },
      },
      refreshTokens: [], // NEW
    });

    const respoPassword = await bcrypt.hash('respo123', 12);
    await User.create({
      employeeId: respoEmployee._id,
      email: 'mohamed@leprintemps.com',
      password: respoPassword,
      isActive: true,
      permissions: {
        planning:  { view: true, create: true, edit: true, delete: false },
        employees: { view: true, create: false, edit: false, delete: false },
        caisse:    { view: true, create: false, edit: false, delete: false },
        shop:      { view: true, create: false, edit: false, delete: false },
      },
      refreshTokens: [], // NEW
    });

    console.log('✅ Users created');
    console.log('');
    console.log('🎉 Seed completed successfully!');
    console.log('');
    console.log('Test accounts:');
    console.log('BOSS  → email: ghiles@leprintemps.com  | password: boss123');
    console.log('RESPO → email: mohamed@leprintemps.com | password: respo123');

    process.exit(0);

  } catch (error: any) {
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  }
};

seed();