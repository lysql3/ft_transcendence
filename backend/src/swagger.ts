import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AuthService } from '@thallesp/nestjs-better-auth';
import type { Path } from 'better-auth/plugins/open-api';
import type { Response } from 'express';
import type { createAuth } from './auth.js';

const docsPath = '/api/docs';
const apiDocumentPath = `${docsPath}-json`;
const authDocumentPath = `${docsPath}-auth-json`;
const sessionScheme = 'better-auth.session_token';
const challengeScheme = 'emailOtpChallenge';

const guestAuthPaths = new Set([
  '/sign-up/email', '/sign-in/email', '/sign-in/username', '/sign-in/social',
  '/callback/{id}', '/is-username-available', '/get-session', '/sign-out',
  '/verify-email', '/send-verification-email', '/request-password-reset',
  '/reset-password', '/reset-password/{token}', '/ok', '/error',
]);
const otpPaths = new Set(['/two-factor/send-otp', '/two-factor/verify-otp']);
const passwordAuthPaths = new Set(['/sign-up/email', '/sign-in/email', '/sign-in/username']);

function documentPendingSignIn(operation: NonNullable<Path['post']>) {
  const response = operation.responses?.['200'];
  const media = response?.content?.['application/json'];
  const pending = {
    type: 'object',
    required: ['twoFactorRedirect', 'twoFactorMethods'],
    properties: {
      twoFactorRedirect: { type: 'boolean', const: true },
      twoFactorMethods: { type: 'array', items: { type: 'string', enum: ['otp'] } },
    },
  };

  return {
    ...operation,
    description: [operation.description,
      'With email OTP enabled, a successful password step sets a temporary challenge cookie. Verify the email code to finish signing in.',
    ].filter(Boolean).join('\n\n'),
    responses: {
      ...operation.responses,
      '200': {
        ...response,
        description: 'Password step accepted. The response indicates whether an email code is required.',
        content: {
          ...response?.content,
          'application/json': { schema: media?.schema ? { anyOf: [media.schema, pending] } : pending },
        },
      },
    },
  };
}

export async function setupSwagger(app: INestApplication) {
  const auth = app.get<AuthService<ReturnType<typeof createAuth>>>(AuthService).instance;
  const context = await auth.$context;
  const sessionCookie = context.authCookies.sessionToken.name;
  const config = new DocumentBuilder()
    .setTitle('ft_transcendence API')
    .setDescription('Application REST API. Sign in to the app on this origin to use session-protected endpoints.')
    .setVersion('1.0')
    .addServer('/')
    .addCookieAuth(sessionCookie, { type: 'apiKey' }, sessionScheme)
    .build();

  const schema = await auth.api.generateOpenAPISchema();
  const otpEnabled = Object.keys(schema.paths).some((path) => otpPaths.has(path));
  const authDocument = {
    ...schema,
    info: {
      ...schema.info,
      title: 'ft_transcendence Authentication',
      description: 'Better Auth routes for sign-in, sessions, and accounts. GitHub and email delivery depend on the local configuration.',
    },
    servers: [{ url: new URL(context.baseURL).pathname }],
    security: [],
    components: {
      ...schema.components,
      securitySchemes: {
        [sessionScheme]: { type: 'apiKey', in: 'cookie', name: sessionCookie },
        ...(otpEnabled ? {
          [challengeScheme]: { type: 'apiKey', in: 'cookie', name: context.createAuthCookie('email_2fa').name },
        } : {}),
      },
    },
    paths: Object.fromEntries(Object.entries(schema.paths).map(([path, methods]) => {
      const security = otpPaths.has(path)
        ? [{ [challengeScheme]: [] }]
        : guestAuthPaths.has(path) ? [] : [{ [sessionScheme]: [] }];
      const operations = Object.fromEntries(Object.entries(methods).map(([method, operation]) => [
        method,
        {
          ...(otpEnabled && passwordAuthPaths.has(path) ? documentPendingSignIn(operation) : operation),
          security,
        },
      ]));
      return [path, operations];
    })),
  };

  app.getHttpAdapter().get(authDocumentPath, (_request: unknown, response: Response) => {
    response.json(authDocument);
  });
  SwaggerModule.setup(docsPath, app, () => SwaggerModule.createDocument(app, config), {
    explorer: true,
    swaggerOptions: {
      docExpansion: 'none',
      validatorUrl: null,
      withCredentials: true,
      urls: [
        { url: apiDocumentPath, name: 'Application API' },
        { url: authDocumentPath, name: 'Authentication API' },
      ],
    },
  });
}
