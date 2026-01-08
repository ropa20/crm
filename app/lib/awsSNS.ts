/* import AWS from 'aws-sdk';

AWS.config.update({
  region: 'us-east-1', // Ensure this is your correct AWS region
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
});

const sns = new AWS.SNS();

export async function sendOTP(phoneNumber: string, otp: string) {
  try {
    const params = {
      Message: `Your OTP is: ${otp}`,
      PhoneNumber: phoneNumber, // Ensure this format is correct
    };

    await sns.publish(params).promise();
    console.log(`OTP sent to ${phoneNumber}: ${otp}`);
    return true;
  } catch (error) {
    console.error('SNS Error:', error);
    return false;
  }
}
 */