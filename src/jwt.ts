import {APIGatewayProxyEvent} from 'aws-lambda';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import jwkToPem from 'jwk-to-pem';
import dotenv from 'dotenv';
import {HttpException} from '@nestjs/common';

// Load environment variables
dotenv.config();

// JWT authentication middleware
export const jwtAuthMiddleware = async (event: APIGatewayProxyEvent) => {
  const token = event.headers.Authorization?.split(' ')[1]; // Get Bearer token from headers
  if (!token) {
    throw new HttpException('Authorization token is missing', 401);
  }

  // Decode the token header to get the `kid`
  const decodedHeader = JSON.parse(Buffer.from(token.split('.')[0], 'base64').toString());

  try {
    // Fetch the JWKs from Cognito
    const region = process.env.AWS_REGION!;
    const pool = process.env.COGNITO_USER_POOL_ID!;
    const response = await axios.get(
      `https://cognito-idp.${region}.amazonaws.com/${pool}/.well-known/jwks.json`,
    );
    const jwks = response.data.keys;

    // Find the signing key by `kid`
    const signingKey = jwks.find((key: any) => key.kid === decodedHeader.kid);
    if (!signingKey) {
      throw new HttpException('Public key not found', 401);
    }

    const pem = jwkToPem(signingKey);

    // Verify the token
    const decodedToken = jwt.verify(token, pem, {algorithms: ['RS256']});

    // Attach user info to the event for downstream use
    (event as any).user = decodedToken;
  } catch (err) {
    throw new HttpException('Invalid token', 401);
  }
};
