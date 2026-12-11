import User from '../models/User.js';

export const syncClerkUser = async (user) => {
    const addresses = user.emailAddresses || user.email_addresses || [];
    const primaryId = user.primaryEmailAddressId || user.primary_email_address_id;
    const primary = addresses.find(address => address.id === primaryId) || addresses[0];
    const email = primary?.emailAddress || primary?.email_address;
    const name = [user.firstName || user.first_name, user.lastName || user.last_name]
        .filter(Boolean).join(' ') || user.username || email?.split('@')[0] || 'User';
    const fields = { name, image: user.imageUrl || user.image_url || '' };
    if (email) fields.email = email;
    return User.updateOne({ _id: user.id }, { $set: fields }, { upsert: true });
};
