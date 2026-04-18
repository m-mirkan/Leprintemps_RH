import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
dotenv.config();

import Shop from './models/Shop';
import Department from './models/Department';
import Role from './models/Role';
import Employee from './models/Employee';
import User from './models/User';
import Planning from './models/Planning';

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log('✅ MongoDB connected');

    await Planning.deleteMany({});
    await User.deleteMany({});
    await Employee.deleteMany({});
    await Role.deleteMany({});
    await Department.deleteMany({});
    await Shop.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // ─── SHOPS ───────────────────────────────────────────
    const shopAlger = await Shop.create({ name: 'Alger Centre', city: 'Alger',     address: '1 Rue Didouche Mourad', phone: '021000001' });
    const shopBlida = await Shop.create({ name: 'Blida',        city: 'Blida',     address: '5 Rue de la Liberté',   phone: '025000001' });
    const shopTizi  = await Shop.create({ name: 'Tizi Ouzou',   city: 'Tizi Ouzou',address: '12 Rue Abane Ramdane',  phone: '026000001' });
    console.log('✅ Shops: Alger Centre, Blida, Tizi Ouzou');

    // ─── DEPARTMENTS ─────────────────────────────────────
    const deptAlger = await Department.create({ name: 'Caisse', shopId: shopAlger._id, pauseEnabled: true });
    const deptBlida = await Department.create({ name: 'Caisse', shopId: shopBlida._id, pauseEnabled: true });
    const deptTizi  = await Department.create({ name: 'Caisse', shopId: shopTizi._id,  pauseEnabled: true });

    // ─── ROLES ───────────────────────────────────────────
    const roleChefA  = await Role.create({ name: 'CHEF_CAISSE',   label: 'Chef Caissier', departmentId: deptAlger._id });
    const roleCaisA  = await Role.create({ name: 'CAISSIER',      label: 'Caissier',       departmentId: deptAlger._id });
    const roleAideA  = await Role.create({ name: 'AIDE_CAISSIER', label: 'Aide Caissier',  departmentId: deptAlger._id });

    const roleChefB  = await Role.create({ name: 'CHEF_CAISSE',   label: 'Chef Caissier', departmentId: deptBlida._id });
    const roleCaisB  = await Role.create({ name: 'CAISSIER',      label: 'Caissier',       departmentId: deptBlida._id });
    const roleAideB  = await Role.create({ name: 'AIDE_CAISSIER', label: 'Aide Caissier',  departmentId: deptBlida._id });

    const roleChefT  = await Role.create({ name: 'CHEF_CAISSE',   label: 'Chef Caissier', departmentId: deptTizi._id });
    const roleCaisT  = await Role.create({ name: 'CAISSIER',      label: 'Caissier',       departmentId: deptTizi._id });
    const roleAideT  = await Role.create({ name: 'AIDE_CAISSIER', label: 'Aide Caissier',  departmentId: deptTizi._id });
    console.log('✅ Roles created');

    // ─── EMPLOYEES ───────────────────────────────────────
    const bossEmp    = await Employee.create({ fullName: 'Ghiles Boudiaf',    email: 'ghiles@leprintemps.com',   phone: '0550000001', matricule: 'EMP-001', joinDate: new Date('2018-01-01'), roleId: roleChefA._id,  shopIds: [],             departmentId: deptAlger._id, profile: 'GRADUATED', status: 'ACTIVE' });
    const respoAlger = await Employee.create({ fullName: 'Mohamed Cherfa',    email: 'mohamed@leprintemps.com',  phone: '0550000002', matricule: 'EMP-002', joinDate: new Date('2020-03-01'), roleId: roleChefA._id,  shopIds: [shopAlger._id], departmentId: deptAlger._id, profile: 'GRADUATED', status: 'ACTIVE' });
    const karimA     = await Employee.create({ fullName: 'Karim Bensaid',     email: 'karim@leprintemps.com',    phone: '0550000003', matricule: 'EMP-003', joinDate: new Date('2021-06-01'), roleId: roleCaisA._id,  shopIds: [shopAlger._id], departmentId: deptAlger._id, profile: 'STUDENT',   status: 'ACTIVE' });
    const saraA      = await Employee.create({ fullName: 'Sara Maamar',       email: 'sara@leprintemps.com',     phone: '0550000004', matricule: 'EMP-004', joinDate: new Date('2021-09-01'), roleId: roleCaisA._id,  shopIds: [shopAlger._id], departmentId: deptAlger._id, profile: 'STUDENT',   status: 'ACTIVE' });
    const aminaA     = await Employee.create({ fullName: 'Amina Ferhat',      email: 'amina@leprintemps.com',    phone: '0550000005', matricule: 'EMP-005', joinDate: new Date('2022-01-15'), roleId: roleCaisA._id,  shopIds: [shopAlger._id], departmentId: deptAlger._id, profile: 'GRADUATED', status: 'ACTIVE' });
    const yacineA    = await Employee.create({ fullName: 'Yacine Ouali',      email: 'yacine@leprintemps.com',   phone: '0550000006', matricule: 'EMP-006', joinDate: new Date('2022-04-01'), roleId: roleAideA._id,  shopIds: [shopAlger._id], departmentId: deptAlger._id, profile: 'STUDENT',   status: 'ACTIVE' });
    const lindaA     = await Employee.create({ fullName: 'Linda Hamdi',       email: 'linda@leprintemps.com',    phone: '0550000007', matricule: 'EMP-007', joinDate: new Date('2022-06-01'), roleId: roleAideA._id,  shopIds: [shopAlger._id], departmentId: deptAlger._id, profile: 'STUDENT',   status: 'ACTIVE' });

    const respoBlida = await Employee.create({ fullName: 'Nassim Kaci',       email: 'nassim@leprintemps.com',   phone: '0550000010', matricule: 'EMP-010', joinDate: new Date('2019-07-01'), roleId: roleChefB._id,  shopIds: [shopBlida._id], departmentId: deptBlida._id, profile: 'GRADUATED', status: 'ACTIVE' });
    const rymaB      = await Employee.create({ fullName: 'Ryma Belkacem',     email: 'ryma@leprintemps.com',     phone: '0550000011', matricule: 'EMP-011', joinDate: new Date('2021-02-01'), roleId: roleCaisB._id,  shopIds: [shopBlida._id], departmentId: deptBlida._id, profile: 'STUDENT',   status: 'ACTIVE' });
    const bilalB     = await Employee.create({ fullName: 'Bilal Meziane',     email: 'bilal@leprintemps.com',    phone: '0550000012', matricule: 'EMP-012', joinDate: new Date('2021-05-01'), roleId: roleCaisB._id,  shopIds: [shopBlida._id], departmentId: deptBlida._id, profile: 'STUDENT',   status: 'ACTIVE' });
    const souadB     = await Employee.create({ fullName: 'Souad Aichour',     email: 'souad@leprintemps.com',    phone: '0550000013', matricule: 'EMP-013', joinDate: new Date('2022-03-01'), roleId: roleAideB._id,  shopIds: [shopBlida._id], departmentId: deptBlida._id, profile: 'STUDENT',   status: 'ACTIVE' });

    const respoTizi  = await Employee.create({ fullName: 'Idir Ait Yahia',    email: 'idir@leprintemps.com',     phone: '0550000020', matricule: 'EMP-020', joinDate: new Date('2019-11-01'), roleId: roleChefT._id,  shopIds: [shopTizi._id],  departmentId: deptTizi._id,  profile: 'GRADUATED', status: 'ACTIVE' });
    const thinT      = await Employee.create({ fullName: 'Thinhinane Moula',  email: 'thinhinane@leprintemps.com',phone:'0550000021', matricule: 'EMP-021', joinDate: new Date('2021-01-01'), roleId: roleCaisT._id,  shopIds: [shopTizi._id],  departmentId: deptTizi._id,  profile: 'STUDENT',   status: 'ACTIVE' });
    const massiT     = await Employee.create({ fullName: 'Massinissa Guebli', email: 'massi@leprintemps.com',    phone: '0550000022', matricule: 'EMP-022', joinDate: new Date('2021-08-01'), roleId: roleCaisT._id,  shopIds: [shopTizi._id],  departmentId: deptTizi._id,  profile: 'STUDENT',   status: 'ACTIVE' });
    const lydiaT     = await Employee.create({ fullName: 'Lydia Mebarki',     email: 'lydia@leprintemps.com',    phone: '0550000023', matricule: 'EMP-023', joinDate: new Date('2022-02-01'), roleId: roleAideT._id,  shopIds: [shopTizi._id],  departmentId: deptTizi._id,  profile: 'STUDENT',   status: 'ACTIVE' });
    console.log('✅ Employees created');

    // ─── USERS ───────────────────────────────────────────
    const hp = async (p: string) => bcrypt.hash(p, 12);
    const fullPerms  = { planning: { view:true,create:true,edit:true,delete:true }, employees: { view:true,create:true,edit:true,delete:true }, caisse: { view:true,create:true,edit:true,delete:true }, shop: { view:true,create:true,edit:true,delete:true } };
    const respoPerms = { planning: { view:true,create:true,edit:true,delete:false }, employees: { view:true,create:false,edit:false,delete:false }, caisse: { view:true,create:false,edit:false,delete:false }, shop: { view:true,create:false,edit:false,delete:false } };

    await User.create({ employeeId: bossEmp._id,    email: 'ghiles@leprintemps.com',    password: await hp('boss123'),  isActive: true, permissions: fullPerms,  refreshTokens: [] });
    await User.create({ employeeId: respoAlger._id, email: 'mohamed@leprintemps.com',   password: await hp('respo123'), isActive: true, permissions: respoPerms, refreshTokens: [] });
    await User.create({ employeeId: respoBlida._id, email: 'nassim@leprintemps.com',    password: await hp('respo123'), isActive: true, permissions: respoPerms, refreshTokens: [] });
    await User.create({ employeeId: respoTizi._id,  email: 'idir@leprintemps.com',      password: await hp('respo123'), isActive: true, permissions: respoPerms, refreshTokens: [] });
    console.log('✅ Users created');

    // ─── PLANNINGS FOR TODAY April 15, 2026 ──────────────
    // DAY shift: opens 08:00, closes 20:00
    // NIGHT shift: opens 20:00, closes 08:00 next day
    // Status = DRAFT — the cron will promote to LIVE when shiftStart is reached
    const today = new Date('2026-04-15T00:00:00.000Z');

    // ── ALGER DAY ──
    const planAlgerDay = await Planning.create({
      date: today, shift: 'DAY',
      shiftStart: '08:00', shiftEnd: '20:00',
      shopId: shopAlger._id, departmentId: deptAlger._id,
      createdBy: bossEmp._id, status: 'DRAFT',
      entries: [
        { employeeId: respoAlger._id, startTime: '08:00', endTime: '16:00', totalHours: 8,  state: 'SCHEDULED' },
        { employeeId: karimA._id,     startTime: '08:00', endTime: '14:00', totalHours: 6,  state: 'SCHEDULED' },
        { employeeId: saraA._id,      startTime: '09:00', endTime: '17:00', totalHours: 8,  state: 'SCHEDULED' },
        { employeeId: aminaA._id,     startTime: '10:00', endTime: '18:00', totalHours: 8,  state: 'SCHEDULED' },
        { employeeId: yacineA._id,    startTime: '12:00', endTime: '20:00', totalHours: 8,  state: 'SCHEDULED' },
        { employeeId: lindaA._id,     startTime: '12:00', endTime: '20:00', totalHours: 8,  state: 'SCHEDULED' },
      ],
    });

    // ── ALGER NIGHT ──
    const planAlgerNight = await Planning.create({
      date: today, shift: 'NIGHT',
      shiftStart: '20:00', shiftEnd: '08:00',
      shopId: shopAlger._id, departmentId: deptAlger._id,
      createdBy: bossEmp._id, status: 'DRAFT',
      entries: [
        { employeeId: karimA._id,  startTime: '20:00', endTime: '02:00', totalHours: 6, state: 'SCHEDULED' },
        { employeeId: yacineA._id, startTime: '20:00', endTime: '04:00', totalHours: 8, state: 'SCHEDULED' },
      ],
    });

    // ── BLIDA DAY ──
    const planBlidaDay = await Planning.create({
      date: today, shift: 'DAY',
      shiftStart: '08:00', shiftEnd: '20:00',
      shopId: shopBlida._id, departmentId: deptBlida._id,
      createdBy: bossEmp._id, status: 'DRAFT',
      entries: [
        { employeeId: respoBlida._id, startTime: '08:00', endTime: '16:00', totalHours: 8, state: 'SCHEDULED' },
        { employeeId: rymaB._id,      startTime: '08:00', endTime: '16:00', totalHours: 8, state: 'SCHEDULED' },
        { employeeId: bilalB._id,     startTime: '10:00', endTime: '18:00', totalHours: 8, state: 'SCHEDULED' },
        { employeeId: souadB._id,     startTime: '12:00', endTime: '20:00', totalHours: 8, state: 'SCHEDULED' },
      ],
    });

    // ── TIZI DAY ──
    const planTiziDay = await Planning.create({
      date: today, shift: 'DAY',
      shiftStart: '08:00', shiftEnd: '20:00',
      shopId: shopTizi._id, departmentId: deptTizi._id,
      createdBy: bossEmp._id, status: 'DRAFT',
      entries: [
        { employeeId: respoTizi._id, startTime: '08:00', endTime: '16:00', totalHours: 8, state: 'SCHEDULED' },
        { employeeId: thinT._id,     startTime: '08:00', endTime: '16:00', totalHours: 8, state: 'SCHEDULED' },
        { employeeId: massiT._id,    startTime: '10:00', endTime: '18:00', totalHours: 8, state: 'SCHEDULED' },
        { employeeId: lydiaT._id,    startTime: '12:00', endTime: '20:00', totalHours: 8, state: 'SCHEDULED' },
      ],
    });

    console.log('✅ Plannings created (DRAFT — will auto-promote to LIVE at shiftStart)');
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  ACCOUNTS');
    console.log('  BOSS  → ghiles@leprintemps.com   / boss123  (all shops)');
    console.log('  RESPO → mohamed@leprintemps.com  / respo123 (Alger)');
    console.log('  RESPO → nassim@leprintemps.com   / respo123 (Blida)');
    console.log('  RESPO → idir@leprintemps.com     / respo123 (Tizi)');
    console.log('');
    console.log('  PLANNINGS — April 15, 2026');
    console.log(`  Alger DAY   08:00-20:00  → ${planAlgerDay._id}`);
    console.log(`  Alger NIGHT 20:00-08:00  → ${planAlgerNight._id}`);
    console.log(`  Blida DAY   08:00-20:00  → ${planBlidaDay._id}`);
    console.log(`  Tizi  DAY   08:00-20:00  → ${planTiziDay._id}`);
    console.log('');
    console.log('  ℹ️  Plannings are DRAFT. The cron promotes them to LIVE');
    console.log('     when now >= shiftStart. To test immediately, run seed');
    console.log('     and the live page will show them once shiftStart passes.');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    process.exit(0);
  } catch (error: any) {
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  }
};

seed();