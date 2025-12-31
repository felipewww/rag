import '../config'
import {Embed} from "@/domain/make-db/embed";

new Embed()
    .execute()
    .catch(console.error);
