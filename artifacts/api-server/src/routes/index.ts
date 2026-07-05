import { Router, type IRouter } from "express";
import healthRouter from "./health";
import niftyRouter from "./nifty";

const router: IRouter = Router();

router.use(healthRouter);
router.use(niftyRouter);

export default router;
