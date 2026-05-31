import {
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsEnum,
  IsUrl,
  Length,
} from 'class-validator';

export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say',
}

export class UpdateProfileDto {
  @IsEnum(Gender, { message: '性别格式不正确' })
  @IsOptional()
  gender?: Gender;

  @IsInt({ message: '年龄必须是整数' })
  @Min(1, { message: '年龄不能小于1岁' })
  @Max(150, { message: '年龄不能大于150岁' })
  @IsOptional()
  age?: number;

  @IsString({ message: '职业必须是字符串' })
  @Length(0, 100, { message: '职业长度不能超过100个字符' })
  @IsOptional()
  occupation?: string;

  @IsString({ message: '昵称必须是字符串' })
  @Length(0, 100, { message: '昵称长度不能超过100个字符' })
  @IsOptional()
  nickname?: string;

  @IsUrl({}, { message: '头像URL格式不正确' })
  @IsOptional()
  avatar?: string;

  @IsInt({ message: 'PHQ-9分数必须是整数' })
  @Min(0, { message: 'PHQ-9分数不能小于0' })
  @Max(27, { message: 'PHQ-9分数不能大于27' })
  @IsOptional()
  phq9Score?: number;

  @IsInt({ message: 'GAD-7分数必须是整数' })
  @Min(0, { message: 'GAD-7分数不能小于0' })
  @Max(21, { message: 'GAD-7分数不能大于21' })
  @IsOptional()
  gad7Score?: number;

  @IsString({ message: '偏好设置必须是字符串' })
  @IsOptional()
  preferences?: string;

  @IsString({ message: '紧急联系人姓名必须是字符串' })
  @Length(0, 50, { message: '紧急联系人姓名长度不能超过50个字符' })
  @IsOptional()
  emergencyContactName?: string;

  @IsString({ message: '紧急联系人电话必须是字符串' })
  @Length(0, 20, { message: '紧急联系人电话长度不能超过20个字符' })
  @IsOptional()
  emergencyContactPhone?: string;
}
