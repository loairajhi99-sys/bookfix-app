import { Router, type IRouter } from "express";
import healthRouter from "./health";
import meRouter from "./me";
import customerRouter from "./customer";
import bookingsRouter from "./bookings";
import workshopRouter from "./workshop";
import adminRouter from "./admin";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(meRouter);
router.use(customerRouter);
router.use(bookingsRouter);
router.use(workshopRouter);
router.use(adminRouter);
router.use(storageRouter);

export default router;
