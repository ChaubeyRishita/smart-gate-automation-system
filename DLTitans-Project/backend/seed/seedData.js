// Import Firestore database instance
import db from '../config/firestoreConfig.js';
import { setUserRole } from '../utils/setUserRole.js';

// Seed Resident User
async function seedResidentUser() {
  try {
    const residentData = {
      displayName: 'John Doe',
      email: 'exampleres@yahoo.com',
      phone: '+1234567890',
      householdId: 'household_001',
      role: 'resident',
      createdAt: new Date(),
    };

    const docRef = await db.collection('users').add(residentData);
    console.log(`Resident user added with ID: ${docRef.id}`);

    // Optionally assign custom claim if the user exists in Firebase Auth
    
    await setUserRole('<resident_uid>', 'resident');
  } catch (error) {
    console.error('Error seeding resident user:', error.message);
  }
}

// Seed Guard User
async function seedGuardUser() {
  try {
    const guardData = {
      displayName: 'Jane Smith',
      email: 'exampleguard@yahoo.com',
      phone: '+1234567891',
      householdId: 'household_002',
      role: 'guard',
      createdAt: new Date(),
    };

    const docRef = await db.collection('users').add(guardData);
    console.log(`Guard user added with ID: ${docRef.id}`);

    await setUserRole('<guard_uid>', 'guard');
  } catch (error) {
    console.error('Error seeding guard user:', error.message);
  }
}

// Seed Admin User
async function seedAdminUser() {
  try {
    const adminData = {
      displayName: 'Admin User',
      email: 'exampleadmin@yahoo.com',
      phone: '+1234567892',
      householdId: 'household_003',
      role: 'admin',
      createdAt: new Date(),
    };

    const docRef = await db.collection('users').add(adminData);
    console.log(`Admin user added with ID: ${docRef.id}`);

     await setUserRole('<admin_uid>', 'admin');
  } catch (error) {
    console.error('Error seeding admin user:', error.message);
  }
}

// Seed Households
async function seedHouseholds() {
  try {
    const households = [
      { householdId: 'household_001', address: 'A-101', residentId: '<resident_uid>', createdAt: new Date() },
      { householdId: 'household_002', address: 'Gate Security', residentId: '<guard_uid>', createdAt: new Date() },
      { householdId: 'household_003', address: 'Admin Office', residentId: '<admin_uid>', createdAt: new Date() },
    ];

    for (const household of households) {
      const docRef = await db.collection('households').add(household);
      console.log(`Household added with ID: ${docRef.id}`);
    }
  } catch (error) {
    console.error('Error seeding households:', error.message);
  }
}

// Seed Sample Visitor
async function seedSampleVisitor() {
  try {
    const visitorData = {
      name: 'Visitor One',
      nameLower: 'visitor one',
      phone: '+1234567893',
      purpose: 'Meeting',
      hostHouseholdId: 'household_001',
      status: 'pending',
      approvedBy: null,
      approvedAt: null,
      createdAt: new Date(),
    };

    const docRef = await db.collection('visitors').add(visitorData);
    console.log(`Sample visitor added with ID: ${docRef.id}`);
  } catch (error) {
    console.error('Error seeding sample visitor:', error.message);
  }
}

// Run all seeding
async function runSeed() {
  console.log('--- Starting database seeding ---');
  await seedResidentUser();
  await seedGuardUser();
  await seedAdminUser();
  await seedHouseholds();
  await seedSampleVisitor();
  console.log('--- Seeding complete ---');
}

runSeed();
