import { Request, Response, NextFunction } from "express";
import { annotationService } from "../services/annotation.service";

export async function getAnnotations(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const urlFilter = req.query.url as string | undefined;
    const annotations = await annotationService.getAll(urlFilter);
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
    const annotation = await annotationService.getById(req.params.id);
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
    const newAnnotation = await annotationService.create(req.body);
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
    const updated = await annotationService.update(req.params.id, req.body);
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
    const deleted = await annotationService.delete(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Annotation not found" });
      return;
    }
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
}
