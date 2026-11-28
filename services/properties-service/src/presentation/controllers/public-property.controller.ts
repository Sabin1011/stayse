import type { Request, Response, NextFunction } from "express";

import { GetPublishedPropertiesUseCase } from "../../application/use-cases/public/get-published-properties.use-case.js";

import { GetPublishedPropertyByIdUseCase } from "../../application/use-cases/public/get-published-property-by-id.use-case.js";

import { SearchPublishedPropertiesUseCase } from "../../application/use-cases/public/search-published-properties.use-case.js";

import { getRouteParam } from "../utils/get-route-param.js";

export class PublicPropertyController {
  constructor(
    private readonly getPublishedPropertiesUseCase: GetPublishedPropertiesUseCase,
    private readonly getPublishedPropertyByIdUseCase: GetPublishedPropertyByIdUseCase,
    private readonly searchPublishedPropertiesUseCase: SearchPublishedPropertiesUseCase,
  ) {}

  getAll = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const properties =
        await this.getPublishedPropertiesUseCase.execute();

      res.status(200).json({
        properties,
        total: properties.length,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const property =
        await this.getPublishedPropertyByIdUseCase.execute(
          getRouteParam(req.params.propertyId),
        );

      if (!property) {
        res.status(404).json({
          message: "Published property not found",
        });
        return;
      }

      res.status(200).json({ property });
    } catch (error) {
      next(error);
    }
  };

  search = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const minPrice = this.parseNumber(req.query.minPrice);
      const maxPrice = this.parseNumber(req.query.maxPrice);
      const guests = this.parseNumber(req.query.guests);

      if (
        (req.query.minPrice !== undefined && minPrice === undefined) ||
        (req.query.maxPrice !== undefined && maxPrice === undefined) ||
        (req.query.guests !== undefined && guests === undefined)
      ) {
        res.status(400).json({
          message: "Price and guest filters must be valid numbers",
        });
        return;
      }

      if (
        (minPrice !== undefined && minPrice < 0) ||
        (maxPrice !== undefined && maxPrice < 0) ||
        (guests !== undefined && guests < 1) ||
        (minPrice !== undefined &&
          maxPrice !== undefined &&
          minPrice > maxPrice)
      ) {
        res.status(400).json({
          message: "Invalid search filter values",
        });
        return;
      }

      const amenities =
        typeof req.query.amenities === "string"
          ? req.query.amenities
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          : [];

      const properties =
        await this.searchPublishedPropertiesUseCase.execute({
          ...(typeof req.query.city === "string"
            ? { city: req.query.city }
            : {}),
          ...(typeof req.query.propertyType === "string"
            ? { propertyType: req.query.propertyType }
            : {}),
          ...(minPrice !== undefined ? { minPrice } : {}),
          ...(maxPrice !== undefined ? { maxPrice } : {}),
          ...(guests !== undefined ? { guests } : {}),
          ...(amenities.length ? { amenities } : {}),
        });

      res.status(200).json({
        properties,
        total: properties.length,
      });
    } catch (error) {
      next(error);
    }
  };

  private parseNumber(value: unknown): number | undefined {
    if (typeof value !== "string" || !value.trim()) {
      return undefined;
    }

    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : undefined;
  }
}