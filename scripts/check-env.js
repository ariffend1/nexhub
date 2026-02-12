
const url = process.env.DATABASE_URL || 'NOT_FOUND';
console.log('DATABASE_URL:', url.replace(/:([^:@]+)@/, ':***@'));
