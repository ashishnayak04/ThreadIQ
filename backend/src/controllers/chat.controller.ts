import type { Container } from '../config/container.js';
import { paginatedResponse, successResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { getRouteParam } from '../utils/request.js';

export function createChatController(c: Container) {
  const { chatService } = c;

  const createSession = asyncHandler(async (req, res) => {
    const session = await chatService.createSession(req.user!.id, req.body?.title);
    res.status(201).json(successResponse({ session }));
  });

  const listSessions = asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query);
    const { items, total } = await chatService.listSessions(req.user!.id, pagination);
    res.json(
      paginatedResponse(items, buildPaginationMeta(total, pagination.page, pagination.limit)),
    );
  });

  const getSession = asyncHandler(async (req, res) => {
    const result = await chatService.getSession(req.user!.id, getRouteParam(req, 'sessionId'));
    res.json(successResponse(result));
  });

  const updateSession = asyncHandler(async (req, res) => {
    const session = await chatService.updateSession(
      req.user!.id,
      getRouteParam(req, 'sessionId'),
      req.body.title,
    );
    res.json(successResponse({ session }));
  });

  const archiveSession = asyncHandler(async (req, res) => {
    const session = await chatService.archiveSession(req.user!.id, getRouteParam(req, 'sessionId'));
    res.json(successResponse({ session }));
  });

  const deleteSession = asyncHandler(async (req, res) => {
    await chatService.deleteSession(req.user!.id, getRouteParam(req, 'sessionId'));
    res.status(204).send();
  });

  const sendMessage = asyncHandler(async (req, res) => {
    const result = await chatService.sendMessage(
      req.user!.id,
      getRouteParam(req, 'sessionId'),
      req.body,
    );
    res.status(result.replayed ? 200 : 201).json(successResponse(result));
  });

  const listMessages = asyncHandler(async (req, res) => {
    const pagination = parsePagination(req.query);
    const { session, messages, totalMessages } = await chatService.getSession(
      req.user!.id,
      getRouteParam(req, 'sessionId'),
    );
    res.json(
      successResponse({
        session,
        messages,
        pagination: buildPaginationMeta(totalMessages, pagination.page, pagination.limit),
      }),
    );
  });

  return {
    createSession,
    listSessions,
    getSession,
    updateSession,
    archiveSession,
    deleteSession,
    sendMessage,
    listMessages,
  };
}

export type ChatController = ReturnType<typeof createChatController>;
