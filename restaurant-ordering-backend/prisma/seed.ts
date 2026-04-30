import { ModifierCategory, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ============================================================================
  // RESTAURANT
  // ============================================================================

  const restaurant = await prisma.restaurant.upsert({
    where: { slug: 'main-restaurant' },
    update: {},
    create: {
      name: 'Crispy Chicken House',
      slug: 'main-restaurant',
      description: 'The best fried chicken in town!',
      email: 'info@crispychicken.com',
      phone: '01012345678',
      address: '123 Main Street, Cairo, Egypt',
      taxRate: 0.14,
      deliveryFee: 15.0,
      minimumOrderValue: 50.0,
      preparationTime: 30,
      customerCancellationWindowMinutes: 5,
    },
  });

  console.log('✅ Restaurant created:', restaurant.name);

  // ============================================================================
  // ADMINS
  // ============================================================================

  const password = await bcrypt.hash('Admin@123', 10);

  const superAdmin = await prisma.admin.upsert({
    where: { email: 'superadmin@crispychicken.com' },
    update: {},
    create: {
      email: 'superadmin@crispychicken.com',
      password,
      firstName: 'Super',
      lastName: 'Admin',
      role: 'SUPER_ADMIN',
      restaurantId: restaurant.id,
    },
  });

  const admin = await prisma.admin.upsert({
    where: { email: 'admin@crispychicken.com' },
    update: {},
    create: {
      email: 'admin@crispychicken.com',
      password,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      restaurantId: restaurant.id,
    },
  });

  const staff = await prisma.admin.upsert({
    where: { email: 'staff@crispychicken.com' },
    update: {},
    create: {
      email: 'staff@crispychicken.com',
      password,
      firstName: 'Store',
      lastName: 'Staff',
      role: 'STAFF',
      restaurantId: restaurant.id,
    },
  });

  console.log('✅ Super Admin:', superAdmin.email);
  console.log('✅ Admin:', admin.email);
  console.log('✅ Staff:', staff.email);
  console.log('🔑 Password for all: Admin@123');

  // ============================================================================
  // OPERATING HOURS
  // ============================================================================

  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

  for (const day of days) {
    await prisma.operatingHours.upsert({
      where: { restaurantId_dayOfWeek_openTime: { restaurantId: restaurant.id, dayOfWeek: day as any, openTime: '11:00' } },
      update: {},
      create: { restaurantId: restaurant.id, dayOfWeek: day as any, openTime: '11:00', closeTime: '15:00', shiftLabel: 'Lunch', isClosed: false },
    });
    await prisma.operatingHours.upsert({
      where: { restaurantId_dayOfWeek_openTime: { restaurantId: restaurant.id, dayOfWeek: day as any, openTime: '17:00' } },
      update: {},
      create: { restaurantId: restaurant.id, dayOfWeek: day as any, openTime: '17:00', closeTime: '23:00', shiftLabel: 'Dinner', isClosed: false },
    });
  }

  console.log('✅ Operating hours created');

  // ============================================================================
  // CATEGORIES
  // ============================================================================

  const categoriesData = [
    { name: "🔥 Combos & Meals",         description: "Complete meals — chicken + sides + drink", order: 1 },
    { name: "🍗 Fried Chicken",           description: "Signature crispy fried chicken pieces",   order: 2 },
    { name: "🥪 Chicken Sandwiches",      description: "Loaded chicken sandwiches & burgers",     order: 3 },
    { name: "🌯 Wraps",                   description: "Grilled & crispy chicken wraps",           order: 4 },
    { name: "🍟 Sides",                   description: "Perfect sides to complete your meal",      order: 5 },
    { name: "🥗 Salads",                  description: "Fresh salads with grilled chicken",        order: 6 },
    { name: "🍦 Desserts",                description: "Sweet endings to your meal",               order: 7 },
    { name: "🥤 Drinks",                  description: "Cold drinks, juices & shakes",             order: 8 },
    { name: "🧃 Kids Meals",              description: "Smaller portions for little ones",         order: 9 },
    { name: "🌶️ Nashville Hot",          description: "Our signature Nashville hot style chicken",order: 10 },
  ];

  const categories: Record<string, any> = {};

  for (const cat of categoriesData) {
    const category = await prisma.category.upsert({
      where: { restaurantId_name: { restaurantId: restaurant.id, name: cat.name } },
      update: {},
      create: { restaurantId: restaurant.id, name: cat.name, description: cat.description, displayOrder: cat.order },
    });
    categories[cat.name] = category;
    console.log(`✅ Category: ${cat.name}`);
  }

  // ============================================================================
  // MODIFIERS
  // ============================================================================

  const upsertMod = (name: string, price: number,   category: ModifierCategory, order: number) =>
    prisma.modifier.upsert({
      where: { restaurantId_name: { restaurantId: restaurant.id, name } },
      update: {},
      create: { restaurantId: restaurant.id, name, price, category, displayOrder: order },
    });

  // Spice levels
  const [mild, mediumSpicy, extraSpicy, nashvilleHot] = await Promise.all([
    upsertMod('Mild',           0,  'SPICE_LEVEL', 1),
    upsertMod('Medium Spicy',   0,  'SPICE_LEVEL', 2),
    upsertMod('Extra Spicy',    0,  'SPICE_LEVEL', 3),
    upsertMod('Nashville Hot',  5,  'SPICE_LEVEL', 4),
  ]);
  const spiceLevels = [mild, mediumSpicy, extraSpicy, nashvilleHot];

  // Sauces
  const [bbq, ranch, garlicMayo, buffalosauce, honeymustard, sriracha, sweetChilli] = await Promise.all([
    upsertMod('BBQ Sauce',        5, 'SAUCE', 1),
    upsertMod('Ranch Dip',        5, 'SAUCE', 2),
    upsertMod('Garlic Mayo',      5, 'SAUCE', 3),
    upsertMod('Buffalo Sauce',    5, 'SAUCE', 4),
    upsertMod('Honey Mustard',    5, 'SAUCE', 5),
    upsertMod('Sriracha Mayo',    5, 'SAUCE', 6),
    upsertMod('Sweet Chilli',     5, 'SAUCE', 7),
  ]);
  const allSauces = [bbq, ranch, garlicMayo, buffalosauce, honeymustard, sriracha, sweetChilli];

  // Extras & removals
  const [extraCheese, extraSauce, noPickles, noOnions, noLettuce, addBacon, addJalapenos, addColeslaw] = await Promise.all([
    upsertMod('Extra Cheese',      10, 'EXTRA',   1),
    upsertMod('Extra Sauce',        5, 'EXTRA',   2),
    upsertMod('Add Bacon',         15, 'EXTRA',   3),
    upsertMod('Add Jalapeños',      8, 'EXTRA',   4),
    upsertMod('Add Coleslaw',      10, 'EXTRA',   5),
    upsertMod('No Pickles',         0, 'REMOVAL', 1),
    upsertMod('No Onions',          0, 'REMOVAL', 2),
    upsertMod('No Lettuce',         0, 'REMOVAL', 3),
  ]);
  const commonExtras   = [extraCheese, extraSauce, addBacon, addJalapenos, noPickles, noOnions, noLettuce];
  const sandwichExtras = [extraCheese, extraSauce, addBacon, addJalapenos, addColeslaw, noPickles, noOnions, noLettuce];

  console.log('✅ Modifiers created');

  // ── Helper to link modifiers ───────────────────────────────────────────────
  const linkMods = (menuItemId: string, mods: any[]) =>
    prisma.menuItemModifier.createMany({
      data: mods.map((m) => ({ menuItemId, modifierId: m.id })),
      skipDuplicates: true,
    });

  const upsertVariants = (menuItemId: string, variants: { name: string; priceModifier: number; order: number }[]) =>
    prisma.itemVariant.createMany({
      data: variants.map((v) => ({ menuItemId, name: v.name, priceModifier: v.priceModifier, displayOrder: v.order })),
      skipDuplicates: true,
    });

  // ============================================================================
  // 1. COMBOS & MEALS
  // ============================================================================

  const combosCat = categories["🔥 Combos & Meals"].id;

  const familyFeast = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Family Feast Box' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: combosCat,
      name: 'Family Feast Box',
      description: '12 pieces mixed chicken + 2 large fries + 1 coleslaw + 4 drinks. Feeds 4!',
      price: 299, preparationTime: 35, displayOrder: 1,
    },
  });
  await linkMods(familyFeast.id, spiceLevels);

  const crispyCombo = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Crispy Combo Meal' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: combosCat,
      name: 'Crispy Combo Meal',
      description: '2 pieces crispy chicken + medium fries + coleslaw + soft drink',
      price: 89, preparationTime: 20, displayOrder: 2,
    },
  });
  await upsertVariants(crispyCombo.id, [
    { name: '2 Pieces', priceModifier: 0,  order: 1 },
    { name: '3 Pieces', priceModifier: 20, order: 2 },
    { name: '4 Pieces', priceModifier: 40, order: 3 },
  ]);
  await linkMods(crispyCombo.id, [...spiceLevels, ...allSauces]);

  const sandwichCombo = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Sandwich Combo Meal' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: combosCat,
      name: 'Sandwich Combo Meal',
      description: 'Any chicken sandwich + medium fries + soft drink',
      price: 79, preparationTime: 15, displayOrder: 3,
    },
  });
  await linkMods(sandwichCombo.id, [...spiceLevels, ...allSauces, ...sandwichExtras]);

  const tenderCombo = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Tenders Combo Meal' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: combosCat,
      name: 'Tenders Combo Meal',
      description: '4 chicken tenders + large fries + dipping sauce + drink',
      price: 99, preparationTime: 18, displayOrder: 4,
    },
  });
  await linkMods(tenderCombo.id, [...spiceLevels, ...allSauces]);

  const bucketMeal = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Shareable Bucket Meal' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: combosCat,
      name: 'Shareable Bucket Meal',
      description: '8 pieces mixed + 2 large fries + coleslaw + 2 drinks. Perfect for 2!',
      price: 189, preparationTime: 30, displayOrder: 5,
    },
  });
  await linkMods(bucketMeal.id, spiceLevels);

  console.log('✅ Combos & Meals created');

  // ============================================================================
  // 2. FRIED CHICKEN
  // ============================================================================

  const chickenCat = categories["🍗 Fried Chicken"].id;

  const wings = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Crispy Chicken Wings' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: chickenCat,
      name: 'Crispy Chicken Wings',
      description: 'Signature crispy-coated chicken wings, fried to golden perfection',
      price: 45, preparationTime: 15, displayOrder: 1,
    },
  });
  await upsertVariants(wings.id, [
    { name: '6 pieces',  priceModifier: 0,  order: 1 },
    { name: '12 pieces', priceModifier: 40, order: 2 },
    { name: '18 pieces', priceModifier: 75, order: 3 },
  ]);
  await linkMods(wings.id, [...spiceLevels, ...allSauces]);

  const tenders = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Chicken Tenders' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: chickenCat,
      name: 'Chicken Tenders',
      description: 'Juicy, hand-breaded chicken tenderloins fried until perfectly crispy',
      price: 50, preparationTime: 12, displayOrder: 2,
    },
  });
  await upsertVariants(tenders.id, [
    { name: '4 pieces', priceModifier: 0,  order: 1 },
    { name: '8 pieces', priceModifier: 45, order: 2 },
  ]);
  await linkMods(tenders.id, [...spiceLevels, ...allSauces]);

  const drumsticks = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Chicken Drumsticks' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: chickenCat,
      name: 'Chicken Drumsticks',
      description: 'Thick, meaty drumsticks with our signature crispy coating',
      price: 55, preparationTime: 20, displayOrder: 3,
    },
  });
  await upsertVariants(drumsticks.id, [
    { name: '3 pieces', priceModifier: 0,  order: 1 },
    { name: '6 pieces', priceModifier: 50, order: 2 },
  ]);
  await linkMods(drumsticks.id, [...spiceLevels, ...allSauces]);

  const mixedPieces = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Mixed Chicken Pieces' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: chickenCat,
      name: 'Mixed Chicken Pieces',
      description: 'A mix of wings, drumsticks and thighs — all golden crispy',
      price: 60, preparationTime: 20, displayOrder: 4,
    },
  });
  await upsertVariants(mixedPieces.id, [
    { name: '4 pieces', priceModifier: 0,  order: 1 },
    { name: '8 pieces', priceModifier: 55, order: 2 },
  ]);
  await linkMods(mixedPieces.id, [...spiceLevels, ...allSauces]);

  const poppers = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Chicken Poppers' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: chickenCat,
      name: 'Chicken Poppers',
      description: 'Bite-sized crispy chicken morsels, perfect for snacking',
      price: 35, preparationTime: 10, displayOrder: 5,
    },
  });
  await upsertVariants(poppers.id, [
    { name: 'Regular (10 pcs)', priceModifier: 0,  order: 1 },
    { name: 'Large (20 pcs)',   priceModifier: 30, order: 2 },
  ]);
  await linkMods(poppers.id, [...spiceLevels, ...allSauces]);

  console.log('✅ Fried Chicken items created');

  // ============================================================================
  // 3. CHICKEN SANDWICHES
  // ============================================================================

  const sandwichCat = categories["🥪 Chicken Sandwiches"].id;

  const classicSandwich = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Classic Chicken Sandwich' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sandwichCat,
      name: 'Classic Chicken Sandwich',
      description: 'Crispy chicken breast, shredded lettuce, tomato, pickles & mayo on a brioche bun',
      price: 40, preparationTime: 10, displayOrder: 1,
    },
  });
  await linkMods(classicSandwich.id, [...spiceLevels, ...allSauces, ...sandwichExtras]);

  const spicySandwich = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Spicy Chicken Sandwich' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sandwichCat,
      name: 'Spicy Chicken Sandwich',
      description: 'Spicy crispy chicken, jalapeños, pepper jack cheese & chipotle mayo',
      price: 45, preparationTime: 10, displayOrder: 2,
    },
  });
  await linkMods(spicySandwich.id, [...allSauces, ...sandwichExtras]);

  const doubleStack = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Double Stack Sandwich' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sandwichCat,
      name: 'Double Stack Sandwich',
      description: 'Two crispy chicken fillets stacked high with double cheese, lettuce & special sauce',
      price: 65, preparationTime: 12, displayOrder: 3,
    },
  });
  await linkMods(doubleStack.id, [...spiceLevels, ...allSauces, ...sandwichExtras]);

  const grilled = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Grilled Chicken Sandwich' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sandwichCat,
      name: 'Grilled Chicken Sandwich',
      description: 'Flame-grilled chicken breast with fresh veggies & light lemon-herb sauce',
      price: 50, preparationTime: 12, displayOrder: 4,
    },
  });
  await linkMods(grilled.id, [...allSauces, ...sandwichExtras]);

  const zinger = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Zinger Burger' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sandwichCat,
      name: 'Zinger Burger',
      description: 'Our signature super-crunchy spiced chicken fillet with house zinger sauce',
      price: 55, preparationTime: 12, displayOrder: 5,
    },
  });
  await linkMods(zinger.id, [...spiceLevels, ...allSauces, ...sandwichExtras]);

  const crunchBurger = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Crunch Tower Burger' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sandwichCat,
      name: 'Crunch Tower Burger',
      description: 'Crispy chicken, hash brown, cheese slice, caramelised onions & smoky BBQ sauce',
      price: 70, preparationTime: 15, displayOrder: 6,
    },
  });
  await linkMods(crunchBurger.id, [...spiceLevels, ...allSauces, ...sandwichExtras]);

  console.log('✅ Sandwiches created');

  // ============================================================================
  // 4. WRAPS
  // ============================================================================

  const wrapsCat = categories["🌯 Wraps"].id;

  const crispyWrap = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Crispy Chicken Wrap' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: wrapsCat,
      name: 'Crispy Chicken Wrap',
      description: 'Crispy chicken strips, lettuce, tomato, cheese & ranch in a flour tortilla',
      price: 42, preparationTime: 10, displayOrder: 1,
    },
  });
  await linkMods(crispyWrap.id, [...spiceLevels, ...allSauces, extraCheese, noPickles, noLettuce, noOnions]);

  const grilledWrap = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Grilled Chicken Wrap' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: wrapsCat,
      name: 'Grilled Chicken Wrap',
      description: 'Tender grilled chicken, fresh vegetables & garlic sauce in a whole-wheat tortilla',
      price: 45, preparationTime: 10, displayOrder: 2,
    },
  });
  await linkMods(grilledWrap.id, [...allSauces, extraCheese, noLettuce, noOnions]);

  const bbqWrap = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'BBQ Chicken Wrap' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: wrapsCat,
      name: 'BBQ Chicken Wrap',
      description: 'Smoky BBQ chicken strips, crispy onions, cheddar & coleslaw in a tortilla',
      price: 48, preparationTime: 10, displayOrder: 3,
    },
  });
  await linkMods(bbqWrap.id, [...spiceLevels, extraCheese, noPickles, noOnions]);

  console.log('✅ Wraps created');

  // ============================================================================
  // 5. SIDES
  // ============================================================================

  const sidesCat = categories["🍟 Sides"].id;

  const fries = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'French Fries' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'French Fries',
      description: 'Golden, crispy skin-on fries seasoned with our house spice blend',
      price: 15, isVegetarian: true, preparationTime: 8, displayOrder: 1,
    },
  });
  await upsertVariants(fries.id, [
    { name: 'Small',  priceModifier: 0,  order: 1 },
    { name: 'Medium', priceModifier: 10, order: 2 },
    { name: 'Large',  priceModifier: 20, order: 3 },
  ]);

  const waffleFries = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Waffle Fries' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'Waffle Fries',
      description: 'Thick-cut waffle-style fries with a crispy outside and fluffy inside',
      price: 22, isVegetarian: true, preparationTime: 10, displayOrder: 2,
    },
  });
  await upsertVariants(waffleFries.id, [
    { name: 'Regular', priceModifier: 0,  order: 1 },
    { name: 'Large',   priceModifier: 12, order: 2 },
  ]);

  const coleslaw = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Creamy Coleslaw' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'Creamy Coleslaw',
      description: 'House-made creamy coleslaw with shredded cabbage, carrot & tangy dressing',
      price: 12, isVegetarian: true, preparationTime: 3, displayOrder: 3,
    },
  });

  const cornCob = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Buttered Corn Cob' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'Buttered Corn Cob',
      description: 'Sweet corn cob grilled and slathered with butter & herbs',
      price: 18, isVegetarian: true, preparationTime: 8, displayOrder: 4,
    },
  });

  const mashedPotato = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Mashed Potato & Gravy' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'Mashed Potato & Gravy',
      description: 'Creamy mashed potato topped with rich chicken gravy',
      price: 20, isVegetarian: false, preparationTime: 5, displayOrder: 5,
    },
  });

  const onionRings = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Crispy Onion Rings' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'Crispy Onion Rings',
      description: 'Beer-battered onion rings fried to a perfect golden crunch',
      price: 18, isVegetarian: true, preparationTime: 8, displayOrder: 6,
    },
  });
  await upsertVariants(onionRings.id, [
    { name: 'Regular (6 pcs)', priceModifier: 0,  order: 1 },
    { name: 'Large (10 pcs)',  priceModifier: 12, order: 2 },
  ]);

  const macNCheese = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Mac & Cheese' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'Mac & Cheese',
      description: 'Creamy four-cheese mac & cheese, baked until bubbly',
      price: 25, isVegetarian: true, preparationTime: 6, displayOrder: 7,
    },
  });

  const garlichBread = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Garlic Bread' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: sidesCat,
      name: 'Garlic Bread',
      description: 'Toasted baguette with garlic butter & parsley — 4 slices',
      price: 14, isVegetarian: true, preparationTime: 5, displayOrder: 8,
    },
  });

  console.log('✅ Sides created');

  // ============================================================================
  // 6. SALADS
  // ============================================================================

  const saladsCat = categories["🥗 Salads"].id;

  const caesarSalad = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Grilled Chicken Caesar Salad' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: saladsCat,
      name: 'Grilled Chicken Caesar Salad',
      description: 'Romaine lettuce, parmesan shavings, croutons & classic Caesar dressing topped with grilled chicken',
      price: 55, isVegetarian: false, preparationTime: 8, displayOrder: 1,
    },
  });

  const greekSalad = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Mediterranean Chicken Salad' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: saladsCat,
      name: 'Mediterranean Chicken Salad',
      description: 'Mixed greens, cucumber, tomato, olives, feta & lemon-herb grilled chicken',
      price: 58, isVegetarian: false, preparationTime: 8, displayOrder: 2,
    },
  });

  const cripySaladBowl = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Crispy Chicken Salad Bowl' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: saladsCat,
      name: 'Crispy Chicken Salad Bowl',
      description: 'Fresh greens, corn, cherry tomatoes, avocado & crispy chicken strips with ranch',
      price: 60, isVegetarian: false, preparationTime: 8, displayOrder: 3,
    },
  });

  console.log('✅ Salads created');

  // ============================================================================
  // 7. DESSERTS
  // ============================================================================

  const dessertsCat = categories["🍦 Desserts"].id;

  const vanillaShake = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Vanilla Ice Cream Cup' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: dessertsCat,
      name: 'Vanilla Ice Cream Cup',
      description: 'Smooth and creamy soft-serve vanilla ice cream',
      price: 15, isVegetarian: true, preparationTime: 2, displayOrder: 1,
    },
  });

  const chocolateSundae = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Chocolate Fudge Sundae' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: dessertsCat,
      name: 'Chocolate Fudge Sundae',
      description: 'Creamy soft-serve topped with warm chocolate fudge sauce & whipped cream',
      price: 25, isVegetarian: true, preparationTime: 3, displayOrder: 2,
    },
  });

  const cinnamonDonuts = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Cinnamon Sugar Donuts' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: dessertsCat,
      name: 'Cinnamon Sugar Donuts',
      description: '5 mini fried donuts rolled in cinnamon sugar, served with chocolate dip',
      price: 28, isVegetarian: true, preparationTime: 8, displayOrder: 3,
    },
  });

  const cookieDough = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Warm Cookie & Ice Cream' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: dessertsCat,
      name: 'Warm Cookie & Ice Cream',
      description: 'Freshly baked chocolate chip cookie served warm with a scoop of vanilla ice cream',
      price: 35, isVegetarian: true, preparationTime: 10, displayOrder: 4,
    },
  });

  console.log('✅ Desserts created');

  // ============================================================================
  // 8. DRINKS
  // ============================================================================

  const drinksCat = categories["🥤 Drinks"].id;

  const cola = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Cola' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Cola',
      description: 'Chilled Coca-Cola, ice cold',
      price: 10, isVegetarian: true, isVegan: true, preparationTime: 1, displayOrder: 1,
    },
  });
  await upsertVariants(cola.id, [
    { name: 'Regular (330ml)', priceModifier: 0,  order: 1 },
    { name: 'Large (500ml)',   priceModifier: 5,  order: 2 },
  ]);

  const sprite = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Sprite' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Sprite',
      description: 'Refreshing lemon-lime sparkling drink',
      price: 10, isVegetarian: true, isVegan: true, preparationTime: 1, displayOrder: 2,
    },
  });
  await upsertVariants(sprite.id, [
    { name: 'Regular (330ml)', priceModifier: 0, order: 1 },
    { name: 'Large (500ml)',   priceModifier: 5, order: 2 },
  ]);

  const water = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Still Water' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Still Water',
      description: 'Chilled bottled still water',
      price: 7, isVegetarian: true, isVegan: true, preparationTime: 1, displayOrder: 3,
    },
  });

  const lemonade = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Fresh Lemonade' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Fresh Lemonade',
      description: 'Freshly squeezed lemonade with mint & a touch of sugar',
      price: 25, isVegetarian: true, isVegan: true, preparationTime: 3, displayOrder: 4,
    },
  });
  await upsertVariants(lemonade.id, [
    { name: 'Regular', priceModifier: 0,  order: 1 },
    { name: 'Large',   priceModifier: 10, order: 2 },
  ]);

  const mangoJuice = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Mango Juice' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Mango Juice',
      description: 'Fresh pressed mango juice, naturally sweet',
      price: 28, isVegetarian: true, isVegan: true, preparationTime: 3, displayOrder: 5,
    },
  });

  const milkshakeVanilla = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Vanilla Milkshake' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Vanilla Milkshake',
      description: 'Thick, creamy vanilla milkshake topped with whipped cream',
      price: 38, isVegetarian: true, preparationTime: 5, displayOrder: 6,
    },
  });

  const milkshakeChoco = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Chocolate Milkshake' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Chocolate Milkshake',
      description: 'Rich Belgian chocolate milkshake with whipped cream & chocolate drizzle',
      price: 42, isVegetarian: true, preparationTime: 5, displayOrder: 7,
    },
  });

  const milkshakeStrawberry = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Strawberry Milkshake' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Strawberry Milkshake',
      description: 'Fresh strawberry milkshake blended with real strawberries & cream',
      price: 42, isVegetarian: true, preparationTime: 5, displayOrder: 8,
    },
  });

  const hotChocolate = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Hot Chocolate' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: drinksCat,
      name: 'Hot Chocolate',
      description: 'Velvety hot chocolate made with real cocoa — perfect comfort drink',
      price: 30, isVegetarian: true, preparationTime: 4, displayOrder: 9,
    },
  });

  console.log('✅ Drinks created');

  // ============================================================================
  // 9. KIDS MEALS
  // ============================================================================

  const kidsCat = categories["🧃 Kids Meals"].id;

  const kidsChicken = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: "Kids Chicken 'n' Fries" } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: kidsCat,
      name: "Kids Chicken 'n' Fries",
      description: '2 mini chicken pieces + small fries + kids juice box',
      price: 49, preparationTime: 15, displayOrder: 1,
    },
  });
  await linkMods(kidsChicken.id, [mild, mediumSpicy, bbq, ranch]);

  const kidsTenders = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Kids Tenders Meal' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: kidsCat,
      name: 'Kids Tenders Meal',
      description: '3 mini chicken tenders + small fries + juice box + small ice cream',
      price: 55, preparationTime: 15, displayOrder: 2,
    },
  });
  await linkMods(kidsTenders.id, [mild, ranch, bbq, honeymustard]);

  const kidsPoppers = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Kids Popcorn Meal' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: kidsCat,
      name: 'Kids Popcorn Meal',
      description: '8 popcorn chicken bites + small fries + apple juice',
      price: 45, preparationTime: 12, displayOrder: 3,
    },
  });

  console.log('✅ Kids Meals created');

  // ============================================================================
  // 10. NASHVILLE HOT
  // ============================================================================

  const nashCat = categories["🌶️ Nashville Hot"].id;

  const nashWings = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Nashville Hot Wings' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: nashCat,
      name: 'Nashville Hot Wings',
      description: 'Cayenne-dipped crispy wings with signature Nashville hot oil, pickles & white bread',
      price: 65, preparationTime: 18, displayOrder: 1,
    },
  });
  await upsertVariants(nashWings.id, [
    { name: '6 pieces',  priceModifier: 0,  order: 1 },
    { name: '12 pieces', priceModifier: 55, order: 2 },
  ]);

  const nashSandwich = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Nashville Hot Sandwich' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: nashCat,
      name: 'Nashville Hot Sandwich',
      description: 'Cayenne-glazed crispy chicken on brioche with pickles & honey drizzle',
      price: 58, preparationTime: 14, displayOrder: 2,
    },
  });

  const nashTenders = await prisma.menuItem.upsert({
    where: { restaurantId_name: { restaurantId: restaurant.id, name: 'Nashville Hot Tenders' } },
    update: {},
    create: {
      restaurantId: restaurant.id, categoryId: nashCat,
      name: 'Nashville Hot Tenders',
      description: 'Fiery Nashville-style chicken tenders with cooling ranch dip',
      price: 68, preparationTime: 15, displayOrder: 3,
    },
  });
  await upsertVariants(nashTenders.id, [
    { name: '4 pieces', priceModifier: 0,  order: 1 },
    { name: '8 pieces', priceModifier: 58, order: 2 },
  ]);

  console.log('✅ Nashville Hot items created');

  // ============================================================================
  // PROMO CODES
  // ============================================================================

  const now = new Date();

  const validFrom = new Date(now);
  validFrom.setDate(validFrom.getDate() - 1);

  const validUntil30 = new Date(now);
  validUntil30.setDate(validUntil30.getDate() + 30);

  const validUntil7 = new Date(now);
  validUntil7.setDate(validUntil7.getDate() + 7);

  await prisma.offer.upsert({
    where: { code: 'SUMMER20' },
    update: {},
    create: {
      restaurantId: restaurant.id,
      code: 'SUMMER20',
      description: '20% off on orders above 50 EGP (max discount 100 EGP)',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      minimumOrderValue: 50,
      maxDiscountAmount: 100,
      validFrom,
      validUntil: validUntil30,
      usageLimit: 100,
      usageCount: 0,
      isActive: true,
    },
  });

  await prisma.offer.upsert({
    where: { code: 'WELCOME15' },
    update: {},
    create: {
      restaurantId: restaurant.id,
      code: 'WELCOME15',
      description: '15 EGP off your first order above 80 EGP',
      discountType: 'FIXED',
      discountValue: 15,
      minimumOrderValue: 80,
      maxDiscountAmount: null,
      validFrom,
      validUntil: validUntil30,
      usageLimit: 500,
      usageCount: 0,
      isActive: true,
    },
  });

  await prisma.offer.upsert({
    where: { code: 'NASHVILLE10' },
    update: {},
    create: {
      restaurantId: restaurant.id,
      code: 'NASHVILLE10',
      description: '10% off all Nashville Hot items this week',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minimumOrderValue: 0,
      maxDiscountAmount: 50,
      validFrom,
      validUntil: validUntil7,
      usageLimit: 200,
      usageCount: 0,
      isActive: true,
    },
  });

  console.log('✅ Promo codes created: SUMMER20 / WELCOME15 / NASHVILLE10');

  // ============================================================================
  // DONE
  // ============================================================================

  console.log('\n🎉 Seeding completed!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`🏪  Restaurant : ${restaurant.name}`);
  console.log(`👤  Admins     : superadmin / admin / staff @crispychicken.com`);
  console.log(`🔑  Password   : Admin@123`);
  console.log(`🍗  Categories : 10`);
  console.log(`🍽️  Menu Items : 40+`);
  console.log(`🎁  Promos     : SUMMER20 · WELCOME15 · NASHVILLE10`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });