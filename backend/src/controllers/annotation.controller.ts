import { Request, Response, NextFunction } from "express";
import { annotationService } from "../services/annotation.service";
import { extractClientId } from "../utils/client-id";

export async function getAnnotations(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const urlFilter = req.query.url as string | undefined;
    const clientId = extractClientId(req);
    const annotations = await annotationService.getAll(urlFilter, clientId);
    res.status(200).json(annotations);
  } catch (error) {
    next(error);
  }
}

export async function getAnnotationById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const annotation = await annotationService.getById(req.params.id, clientId);
    if (!annotation) {
      res.status(404).json({ error: "Annotation not found" });
      return;
    }
    res.status(200).json(annotation);
  } catch (error) {
    next(error);
  }
}

export async function createAnnotation(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const newAnnotation = await annotationService.create(req.body, clientId);
    res.status(201).json(newAnnotation);
  } catch (error) {
    next(error);
  }
}

export async function updateAnnotation(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const updated = await annotationService.update(req.params.id, req.body, clientId);
    if (!updated) {
      res.status(404).json({ error: "Annotation not found" });
      return;
    }
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteAnnotation(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const clientId = extractClientId(req);
    const deleted = await annotationService.delete(req.params.id, clientId);
    if (!deleted) {
      res.status(404).json({ error: "Annotation not found" });
      return;
    }
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
}
