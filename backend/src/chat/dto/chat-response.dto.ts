import { ApiProperty } from '@nestjs/swagger';

export class ChatConversationResponseDto {
  @ApiProperty({ type: 'integer', example: 12 })
  id: number;

  @ApiProperty({ description: 'The first participant ID in lexicographic order' })
  userLowId: string;

  @ApiProperty({ description: 'The second participant ID in lexicographic order' })
  userHighId: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}

export class ChatMessageResponseDto {
  @ApiProperty({ type: 'integer', example: 42 })
  id: number;

  @ApiProperty({ type: 'integer', example: 12 })
  conversationId: number;

  @ApiProperty()
  senderId: string;

  @ApiProperty({ maxLength: 2000, example: 'Want to try the next challenge?' })
  content: string;

  @ApiProperty({ type: Date })
  createdAt: Date;
}
