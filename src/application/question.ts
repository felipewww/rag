import '../config'
import {Question} from "@/domain/question/question";

new Question()
    .execute()
    .catch(console.error);
