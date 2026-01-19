import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isVietnamPhoneNumber', async: false })
export class IsVietnamPhoneNumberConstraint
  implements ValidatorConstraintInterface
{
  validate(phone: any, args: ValidationArguments) {
    if (!phone || typeof phone !== 'string') {
      return false;
    }

    // Remove all spaces, dashes, and parentheses
    const cleanedPhone = phone.replace(/[\s\-\(\)]/g, '');

    // Vietnamese phone number patterns:
    // 1. Mobile: 10 digits starting with 0, then 3/5/7/8/9 (e.g., 0912345678, 0812345678)
    // 2. International: 11 digits starting with 84 (e.g., 84912345678)
    // 3. Landline: 10 digits starting with 02 (e.g., 0212345678)

    const mobilePattern = /^0[35789]\d{8}$/; // 0 followed by 3,5,7,8,9 and 8 more digits
    const internationalPattern = /^84[35789]\d{8}$/; // 84 followed by 3,5,7,8,9 and 8 more digits
    const landlinePattern = /^02\d{8}$/; // 02 followed by 8 digits

    return (
      mobilePattern.test(cleanedPhone) ||
      internationalPattern.test(cleanedPhone) ||
      landlinePattern.test(cleanedPhone)
    );
  }

  defaultMessage(args: ValidationArguments) {
    return 'Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam (ví dụ: 0912345678, 0812345678, 0212345678)';
  }
}

export function IsVietnamPhoneNumber(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsVietnamPhoneNumberConstraint,
    });
  };
}

























