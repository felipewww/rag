import '../config'
import {embed} from "@/domain/make-db/embed";

embed()
    .then(result => {
        console.log('Okok!'.green.bold);
    })
    .catch(err => {
        console.error('error!'.red.bold);
        console.error(err);
    })
