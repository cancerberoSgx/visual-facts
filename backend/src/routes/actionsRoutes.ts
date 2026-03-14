import { Router, Request, Response } from 'express';
import { requireRole, JwtPayload } from '../auth';
import { UserRole } from '../enums';
import { getOpenAIKey } from '../repositories/usersRepository';
import { getSpaceAccess } from '../repositories/spacesRepository';
import { createList } from '../repositories/listsRepository';
import { createConcept } from '../repositories/conceptsRepository';
import { addConceptToList } from '../repositories/listsRepository';
import { openaiConceptGenerationTool } from '../tools/openaiConceptGenerationTool';

const router = Router();
type AuthRequest = Request & { user: JwtPayload };

function handleError(res: Response, err: unknown): void {
  console.error(err);
  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(500).json({ error: message });
}

/**
 * POST /api/actions/openai-concept-generation-tool-1
 * Body: { prompt: string, spaceId: number, listName: string }
 * Creates a list populated with AI-generated concepts.
 */
router.post('/actions/openai-concept-generation-tool-1', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const { prompt, spaceId: rawSpaceId, listName } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'prompt is required' }); return;
  }
  if (!rawSpaceId) {
    res.status(400).json({ error: 'spaceId is required' }); return;
  }
  if (!listName || typeof listName !== 'string' || !listName.trim()) {
    res.status(400).json({ error: 'listName is required' }); return;
  }

  const spaceId = Number(rawSpaceId);

  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }

    const apiKey = await getOpenAIKey(user.userId);
    if (!apiKey) {
      res.status(422).json({ error: 'No OpenAI API key configured. Add one in Account settings.' }); return;
    }

    const concepts = await openaiConceptGenerationTool(apiKey, prompt.trim());
    if (concepts.length === 0) {
      res.status(422).json({ error: 'OpenAI returned no concepts for this prompt.' }); return;
    }

    const list = await createList(spaceId, user.userId, listName.trim(), '', {
      llm: 'openai',
      model: 'gpt-4o-mini',
      prompt: prompt.trim(),
    });

    await Promise.all(
      concepts.map(async ({ name, description }) => {
        const concept = await createConcept(spaceId, user.userId, name, description || '');
        await addConceptToList(list.id, concept.id);
      }),
    );

    res.status(201).json({ list, count: concepts.length });
  } catch (err) { handleError(res, err); }
});

export default router;
