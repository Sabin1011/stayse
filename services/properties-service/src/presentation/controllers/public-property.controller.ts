import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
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

      res.status(HttpStatus.OK).json({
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
        res.status(HttpStatus.NOT_FOUND).json({
          message: HttpMessages.PUBLISHED_PROPERTY_NOT_FOUND,
        });
        return;
      }

      res.status(HttpStatus.OK).json({ property });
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
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.INVALID_PRICE_OR_GUEST_FILTER,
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
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.INVALID_SEARCH_FILTER_VALUES,
        });
        return;
      }

      const bounds = this.parseBounds(req.query.bounds);
      if (req.query.bounds !== undefined && !bounds) {
        res.status(HttpStatus.BAD_REQUEST).json({ message: HttpMessages.INVALID_MAP_BOUNDS });
        return;
      }

      const placeBounds = this.parseBounds(req.query.placeBounds);
      const destination = typeof req.query.destination === "string"
        ? req.query.destination.trim()
        : undefined;
      const countryCode = typeof req.query.countryCode === "string"
        ? req.query.countryCode.toUpperCase()
        : undefined;
      if (
        (req.query.placeBounds !== undefined && !placeBounds) ||
        (req.query.destination !== undefined && (!destination || destination.length > 200)) ||
        (req.query.countryCode !== undefined && (!countryCode || !/^[A-Z]{2}$/.test(countryCode)))
      ) {
        res.status(HttpStatus.BAD_REQUEST).json({ message: HttpMessages.INVALID_DESTINATION_FILTER });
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
          ...(bounds ? { bounds } : {}),
          ...(destination ? { destination } : {}),
          ...(placeBounds ? { placeBounds } : {}),
          ...(countryCode ? { countryCode } : {}),
        });

      res.status(HttpStatus.OK).json({
        properties,
        total: properties.length,
      });
    } catch (error) {
      next(error);
    }
  };

  private parseBounds(value: unknown) {
    if (typeof value !== "string") return undefined;

    const parts = value.split(",");
    if (parts.length !== 4) return undefined;

    const [west, south, east, north] = parts.map((part) =>
      this.parseNumber(part),
    );
    if (
      west === undefined || Math.abs(west) > 180 ||
      east === undefined || Math.abs(east) > 180 ||
      south === undefined || Math.abs(south) > 90 ||
      north === undefined || Math.abs(north) > 90 ||
      south >= north || west === east
    ) {
      return undefined;
    }

    return { west, south, east, north };
  }

  private parseNumber(value: unknown): number | undefined {
    if (typeof value !== "string" || !value.trim()) {
      return undefined;
    }

    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : undefined;
  }
}