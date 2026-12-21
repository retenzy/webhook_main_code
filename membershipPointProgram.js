import db from './models/index.js';

export const memberPointProgram = async ({ storeID, customerId }) => {
  try {
    const member = await db.Customers.findOne({
      where: {
        store_id: storeID,
        customer_id: customerId,
        is_member: 1,
      },
    });

    if (!member) {
      return { member: false };
    }

    const programValue = await db.Settings.findOne({
      where: { store_id: storeID, key: 'membership_point_program' },
    });

    let parsedValue = {};

    if (programValue && programValue.value) {
      parsedValue =
        typeof programValue.value === 'string'
          ? JSON.parse(programValue.value)
          : programValue.value;
    }

    return {
      program: parsedValue,
      member: member,
    };

  } catch (error) {
    console.error('Error getting memberPointProgram:', error);
    return { member: false };
  }
};

export const applyMembershipPoints = (points, memberResult) => {

  if (memberResult?.program?.program_status) {
    console.log("Print Points inside if", memberResult?.program?.program_value)
    if (memberResult?.program?.membership_point_program === 'multiplier') {
      console.log("Print Multiplier", parseInt(points) * parseInt(memberResult?.program?.program_value))
      return parseInt(points) * parseInt(memberResult?.program?.program_value);
    } else {
      console.log("Print Fixed", parseInt(points) + parseInt(memberResult?.program?.program_value))

      return parseInt(points) + parseInt(memberResult?.program?.program_value);
    }

  }
  return points;
};
