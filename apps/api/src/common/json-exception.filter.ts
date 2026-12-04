import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * Every error leaves the API as JSON: { statusCode, error, message }.
 * A malformed or empty request body becomes a clean 400, never an HTML stack.
 */
@Catch()
export class JsonExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Http');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<{ method: string; url: string }>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Something went wrong on our side.';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const b = body as Record<string, unknown>;
        if (b.message) message = b.message as string | string[];
        if (b.error) error = String(b.error);
      }
    } else if (exception instanceof SyntaxError) {
      // body-parser rejects malformed JSON with a SyntaxError
      status = HttpStatus.BAD_REQUEST;
      message = 'Request body is not valid JSON.';
      error = 'Bad Request';
    } else if (exception instanceof Error) {
      this.logger.error(`${req.method} ${req.url} — ${exception.message}`, exception.stack);
    }

    res.status(status).json({ statusCode: status, error, message });
  }
}
