import {APIGatewayProxyResult} from 'aws-lambda';

export const createSuccessResponse = (statusCode: number, body: any): APIGatewayProxyResult => ({
  statusCode,
  body: JSON.stringify(body),
});

export const createErrorResponse = (statusCode: number, error: any): APIGatewayProxyResult => ({
  statusCode,
  body: JSON.stringify({error}),
});
