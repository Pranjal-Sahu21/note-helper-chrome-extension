import { Request, Response, NextFunction } from "express";
import { audioService } from "../services/audio.service";
import { extractClientId } from "../utils/client-id";

export async function generateAudio(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const result = await audioService.generateAudio(req.body, clientId);
    if (!result) {
      res.status(404).json({ error: "Summary not found" });
      return;
    }
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function synthesizeAudio(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { content } = req.body as { content: string };
    const mp3Buffer = await audioService.synthesizeMp3(content);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", String(mp3Buffer.length));
    res.setHeader("Content-Disposition", 'attachment; filename="summary.mp3"');
    res.status(200).send(mp3Buffer);
  } catch (error) {
    next(error);
  }
}

export async function getAudioById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const result = await audioService.getById(req.params.id, clientId);
    if (!result) {
      res.status(404).json({ error: "Audio summary not found" });
      return;
    }
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
